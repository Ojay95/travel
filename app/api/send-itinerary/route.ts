import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { buildBrandedItineraryEmail } from '@/src/lib/emailTemplate';
import { getAventturEmailLogoBuffer } from '@/src/lib/emailLogo';
import { sendItineraryEmailLimiter } from '@/src/lib/ratelimit';
import { Destination, ItineraryDay, RecommendedHotel, UserInputs } from '@/src/types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SANDBOX_FROM = 'Aventtur <onboarding@resend.dev>';

interface SendItineraryBody {
  toEmail?: string;
  recipientName?: string;
  title?: string;
  destination?: Destination;
  selectedHotel?: RecommendedHotel;
  itinerary?: ItineraryDay[];
  userInputs?: UserInputs;
  planId?: string | null;
}

function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return req.headers.get('x-real-ip') || 'anonymous';
}

function isDomainVerificationError(errMsg: string): boolean {
  const lower = errMsg.toLowerCase();
  return (
    lower.includes('domain') ||
    lower.includes('not verified') ||
    lower.includes('verify') ||
    lower.includes('validation_error')
  );
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const { success, remaining, reset } = await sendItineraryEmailLimiter.limit(ip);
    if (!success) {
      return NextResponse.json(
        { error: 'Too many itinerary emails sent recently. Please wait a minute and try again.' },
        {
          status: 429,
          headers: {
            'X-RateLimit-Remaining': String(remaining),
            'X-RateLimit-Reset': String(reset),
          },
        }
      );
    }

    let body: SendItineraryBody;
    try {
      body = (await req.json()) as SendItineraryBody;
    } catch {
      return NextResponse.json({ error: 'Invalid JSON request payload.' }, { status: 400 });
    }

    const toEmail = typeof body.toEmail === 'string' ? body.toEmail.trim() : '';
    if (!toEmail || toEmail.length > 254 || !EMAIL_REGEX.test(toEmail)) {
      return NextResponse.json({ error: 'Please provide a valid recipient email address.' }, { status: 400 });
    }

    if (!body.destination?.name || !body.selectedHotel?.name || !Array.isArray(body.itinerary) || body.itinerary.length === 0) {
      return NextResponse.json(
        { error: 'Missing required itinerary details (destination, hotel, or daily schedule).' },
        { status: 400 }
      );
    }

    if (body.itinerary.length > 14) {
      return NextResponse.json(
        { error: 'Itinerary exceeds maximum supported length of 14 days.' },
        { status: 400 }
      );
    }

    const apiKey = process.env.RESEND_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        {
          configured: false,
          error: 'Email delivery is not active yet. Add RESEND_API_KEY in Settings -> Secrets to enable sending.',
        },
        { status: 503 }
      );
    }

    const safeUserInputs: UserInputs = body.userInputs || {
      origin: 'Departure City',
      duration: body.itinerary.length,
      companions: 'Solo',
      interests: [],
      budgetCategory: 'Midrange',
      additionalDetails: '',
    };

    const { subject, html, text } = buildBrandedItineraryEmail({
      title: body.title?.trim() || `${safeUserInputs.duration}-Day Escape in ${body.destination.name}`,
      destination: body.destination,
      selectedHotel: body.selectedHotel,
      itinerary: body.itinerary,
      userInputs: safeUserInputs,
      recipientName: body.recipientName,
      planId: body.planId,
    });

    const resend = new Resend(apiKey);
    const primaryFrom = process.env.RESEND_FROM_EMAIL?.trim() || 'Aventtur <trips@aventtur.com>';
    let logoAttachments: { filename: string; content: Buffer; contentId: string }[] = [];
    try {
      const logoBuffer = await getAventturEmailLogoBuffer();
      logoAttachments = [
        {
          filename: 'aventtur-logo.png',
          content: logoBuffer,
          contentId: 'aventtur-logo',
        },
      ];
    } catch (logoErr) {
      console.warn('[/api/send-itinerary] Inline logo render skipped:', logoErr);
    }

    const firstAttempt = await resend.emails.send({
      from: primaryFrom,
      to: [toEmail],
      replyTo: 'info@aventtur.com',
      subject,
      html,
      text,
      attachments: logoAttachments,
    });

    if (!firstAttempt.error) {
      return NextResponse.json({
        sent: true,
        id: firstAttempt.data?.id || null,
        toEmail,
        fromUsed: primaryFrom,
        usedSandboxSender: false,
      });
    }

    const firstErrMessage = firstAttempt.error.message || 'Resend rejected the email request.';
    const canFallbackToSandbox =
      primaryFrom.toLowerCase() !== SANDBOX_FROM.toLowerCase() && isDomainVerificationError(firstErrMessage);

    if (canFallbackToSandbox) {
      const sandboxAttempt = await resend.emails.send({
        from: SANDBOX_FROM,
        to: [toEmail],
        replyTo: 'info@aventtur.com',
        subject,
        html,
        text,
        attachments: logoAttachments,
      });

      if (!sandboxAttempt.error) {
        return NextResponse.json({
          sent: true,
          id: sandboxAttempt.data?.id || null,
          toEmail,
          fromUsed: SANDBOX_FROM,
          usedSandboxSender: true,
        });
      }

      return NextResponse.json(
        {
          sent: false,
          error: sandboxAttempt.error.message || firstErrMessage,
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        sent: false,
        error: firstErrMessage,
      },
      { status: 502 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected server error while sending itinerary email.';
    console.error('[/api/send-itinerary] Failed:', message);
    return NextResponse.json({ sent: false, error: message }, { status: 500 });
  }
}
