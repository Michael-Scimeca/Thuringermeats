"use client";

import { useState } from "react";
import { getDepositTier, IL_TAX_RATES } from "@/lib/checkout";
import s from "./checkout-details.module.css";

export function DepositSimulator() {
  const [subtotal, setSubtotal] = useState(120);
  const [scaleDeltaPct, setScaleDeltaPct] = useState(2);

  const tax = Number((subtotal * IL_TAX_RATES.grocery).toFixed(2));
  const estTotal = Number((subtotal + tax).toFixed(2));
  const weighedTotal = Number((estTotal * (1 + scaleDeltaPct / 100)).toFixed(2));
  const varianceCap = Math.min(15, subtotal * 0.05);
  const maxCouldPay = Number((estTotal + varianceCap).toFixed(2));

  const tier = getDepositTier(subtotal);
  const flatDeposit = Math.min(tier.deposit, estTotal);
  const flatBalance = Math.max(0, Number((weighedTotal - flatDeposit).toFixed(2)));

  const pctDeposit = Number((estTotal * 0.25).toFixed(2));
  const pctBalance = Math.max(0, Number((weighedTotal - pctDeposit).toFixed(2)));

  return (
    <div className={s.simCard}>
      <div className={s.simHead}>
        <div>
          <span className={s.kicker}>Interactive Counter Math Simulator</span>
          <h3>Flat Deposit Credit vs. 25% Percentage</h3>
        </div>
        <div className={s.simPresetRow}>
          {[38, 84, 124, 245, 440].map((v) => (
            <button
              key={v}
              type="button"
              className={s.presetBtn}
              data-active={subtotal === v || undefined}
              onClick={() => setSubtotal(v)}
            >
              ${v}
            </button>
          ))}
        </div>
      </div>

      <div className={s.sliderGrid}>
        <label className={s.sliderField}>
          <span>Estimated Grocery Subtotal: <strong>${subtotal.toFixed(2)}</strong></span>
          <input
            type="range"
            min={20}
            max={550}
            step={1}
            value={subtotal}
            onChange={(e) => setSubtotal(Number(e.target.value))}
          />
        </label>
        <label className={s.sliderField}>
          <span>Hobart Scale Variance at Pickup: <strong>{scaleDeltaPct >= 0 ? `+${scaleDeltaPct}%` : `${scaleDeltaPct}%`}</strong></span>
          <input
            type="range"
            min={-5}
            max={5}
            step={1}
            value={scaleDeltaPct}
            onChange={(e) => setScaleDeltaPct(Number(e.target.value))}
          />
        </label>
      </div>

      <div className={s.simCols}>
        <div className={s.simBox} data-winner="true">
          <div className={s.simBoxHead}>
            <strong>Option 1 · Flat Order Deposit</strong>
            <span>Active Setup</span>
          </div>
          <dl className={s.simDl}>
            <div><dt>Est. Total (+2.25% IL grocery tax)</dt><dd>${estTotal.toFixed(2)}</dd></div>
            <div><dt>Weighed Scale Total</dt><dd>${weighedTotal.toFixed(2)}</dd></div>
            <div><dt>Flat Deposit Credit Applied</dt><dd className={s.greenVal}>−${flatDeposit.toFixed(2)}</dd></div>
            <div className={s.simFinalRow}><dt>Balance Due at Counter</dt><dd>${flatBalance.toFixed(2)}</dd></div>
          </dl>
          <p className={s.simNote}>
            Clean whole-dollar credit (${flatDeposit.toFixed(2)}) · Max possible charge capped at ${maxCouldPay.toFixed(2)}.
          </p>
        </div>

        <div className={s.simBox}>
          <div className={s.simBoxHead}>
            <strong>Option 2 · 25% Percentage</strong>
            <span>Odd Cents Math</span>
          </div>
          <dl className={s.simDl}>
            <div><dt>Est. Total (+2.25% IL grocery tax)</dt><dd>${estTotal.toFixed(2)}</dd></div>
            <div><dt>Weighed Scale Total</dt><dd>${weighedTotal.toFixed(2)}</dd></div>
            <div><dt>25% Deposit Taken</dt><dd>−${pctDeposit.toFixed(2)}</dd></div>
            <div className={s.simFinalRow}><dt>Balance Due at Counter</dt><dd>${pctBalance.toFixed(2)}</dd></div>
          </dl>
          <p className={s.simNote}>
            Fractional deposit (${pctDeposit.toFixed(2)}) changes every time a shopper adds a rub or sausage link.
          </p>
        </div>
      </div>
    </div>
  );
}

