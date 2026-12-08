"use client";

import React, { useState } from 'react';
import { VacationPlan } from '../types';
import { Luggage, Trash2, Calendar, Users, DollarSign, Compass, ArrowRight, Check, X } from 'lucide-react';
import { motion } from 'motion/react';

interface SavedPlansListProps {
  plans: VacationPlan[];
  onSelect: (plan: VacationPlan) => void;
  onDelete: (id: string) => void;
  onNewTrip: () => void;
}

export default function SavedPlansList({
  plans,
  onSelect,
  onDelete,
  onNewTrip
}: SavedPlansListProps) {
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);

  if (plans.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4 shadow-sm font-sans">
        <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-2 border border-blue-100">
          <Compass className="w-8 h-8 animate-spin-slow" />
        </div>
        <h2 className="text-lg font-display font-extrabold text-slate-900">Your Saved Trips & Itineraries list is empty</h2>
        <p className="text-sm text-slate-500 max-w-sm mx-auto">
          Create custom itineraries, configure your hotel stays, calculate pricing, and save them here.
        </p>
        <button
          onClick={onNewTrip}
          id="btn-create-first-trip"
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-display font-bold text-sm rounded-xl cursor-pointer transition shadow-md shadow-blue-500/10 whitespace-nowrap inline-flex items-center justify-center gap-1 text-center"
        >
          Plan Your First Trip
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 font-sans">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-display font-extrabold text-slate-900 flex items-center gap-1.5">
            <Luggage className="w-5 h-5 text-blue-600" />
            Your Saved Trips & Itineraries
          </h2>
          <p className="text-xs text-slate-500">Instantly reload any planned trip or itinerary—stored locally for offline access.</p>
        </div>
        <span className="text-xs font-bold text-blue-800 bg-blue-100 px-2.5 py-1 rounded-full shrink-0">
          {plans.length} {plans.length === 1 ? 'Trip' : 'Trips'} Saved
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" id="saved-plans-container">
        {plans.map((plan) => {
          const isConfirming = confirmingDeleteId === plan.id;
          return (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all p-5 flex flex-col justify-between relative group shadow-xs animate-fade-in"
            >
              {/* Action buttons (touch-accessible, inline confirm) */}
              <div className="absolute top-4 right-4 z-10 flex items-center gap-1">
                {isConfirming ? (
                  <div className="flex items-center gap-1 bg-red-50 border border-red-200 rounded-lg px-2 py-1 shadow-xs">
                    <span className="text-[11px] font-bold text-red-700 mr-1">Delete?</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmingDeleteId(null);
                        onDelete(plan.id);
                      }}
                      className="p-1 text-white bg-red-600 hover:bg-red-700 rounded transition cursor-pointer"
                      aria-label="Confirm delete"
                      title="Confirm delete"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmingDeleteId(null);
                      }}
                      className="p-1 text-slate-600 hover:bg-slate-200 rounded transition cursor-pointer"
                      aria-label="Cancel delete"
                      title="Cancel"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setConfirmingDeleteId(plan.id);
                    }}
                    id={`btn-delete-plan-${plan.id}`}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all opacity-100 md:opacity-0 md:group-hover:opacity-100 focus:opacity-100 cursor-pointer"
                    title="Delete Travel Plan"
                    aria-label="Delete Travel Plan"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="space-y-3 cursor-pointer" onClick={() => onSelect(plan)}>
                <div className="pr-10">
                  <span className="text-[10px] font-bold tracking-widest text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full uppercase">
                    {plan.destination.country}
                  </span>
                  <h3 className="text-lg font-display font-extrabold text-slate-900 mt-2 hover:text-blue-700 transition line-clamp-2">
                    {plan.title}
                  </h3>
                </div>

                {/* Specs grid */}
                <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-600 font-medium">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{plan.daysCount}d</span>
                  </div>
                  <div className="flex items-center gap-1 border-l border-slate-200 pl-2">
                    <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{plan.userInputs.companions}</span>
                  </div>
                  <div className="flex items-center gap-1 border-l border-slate-200 pl-2">
                    <DollarSign className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{plan.userInputs.budgetCategory}</span>
                  </div>
                </div>

                <div className="text-xs text-slate-600 leading-normal line-clamp-2 font-sans">
                  <strong>Stay:</strong> {plan.selectedHotel.name} (${plan.selectedHotel.costPerNight}/night)
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3.5 mt-4 flex items-center justify-between">
                <span className="text-[10px] text-slate-400">
                  Created on {new Date(plan.createdAt).toLocaleDateString()}
                </span>
                <button
                  onClick={() => onSelect(plan)}
                  id={`btn-select-loaded-plan-${plan.id}`}
                  className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 group-hover:translate-x-1 transition cursor-pointer font-display whitespace-nowrap"
                >
                  <span>Open Plan</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
