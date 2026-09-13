import { verifyUserToken } from "../src/lib/auth-server";
import { NextRequest } from "next/server";

// Mocking NextRequest for local unit testing of the security boundaries
async function runTests() {
  console.log("=== SECURE PLANS API TEST SUITE ===");

  // Test Case 1: Unauthenticated request (no Authorization header)
  const req1 = new NextRequest("http://localhost:3000/api/plans", {
    method: "GET"
  });
  const email1 = await verifyUserToken(req1);
  console.log("Test Case 1 (No Header):", email1 === null ? "PASSED (Securely Rejected)" : "FAILED");

  // Test Case 2: Malformed Authorization header
  const req2 = new NextRequest("http://localhost:3000/api/plans", {
    method: "GET",
    headers: {
      "Authorization": "Basic wrongformat"
    }
  });
  const email2 = await verifyUserToken(req2);
  console.log("Test Case 2 (Malformed Header):", email2 === null ? "PASSED (Securely Rejected)" : "FAILED");

  // Test Case 3: Empty Bearer token
  const req3 = new NextRequest("http://localhost:3000/api/plans", {
    method: "GET",
    headers: {
      "Authorization": "Bearer "
    }
  });
  const email3 = await verifyUserToken(req3);
  console.log("Test Case 3 (Empty Bearer):", email3 === null ? "PASSED (Securely Rejected)" : "FAILED");

  console.log("=== TESTS COMPLETE ===");
}

runTests().catch(console.error);
