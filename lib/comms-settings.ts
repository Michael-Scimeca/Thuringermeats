import savedComms from "./comms-settings.json";

export interface SmsSettings {
  orderConfirmed: string;
  orderReady: string;
  deliveryEnRoute: string;
}

export interface SafetyChecklistState {
  privateRepoDone: boolean;
  ownerAdminPinDone: boolean;
  domainAutoRenewDone: boolean;
  holidayHoursChecked: boolean;
  scaleCalibrationDone: boolean;
  dailyBackupExported: boolean;
  updatedAt: string | null;
  updatedBy: string | null;
}

export interface CommsSettings {
  sms: SmsSettings;
  safetyChecklist: SafetyChecklistState;
}

export const DEFAULT_COMMS: CommsSettings = {
  sms: {
    orderConfirmed:
      "Thuringer Meats: Thanks, {name}! Order {orderNumber} is received for {mode} ({pickupTime}). Cuts are trimmed & weighed to order — we'll text you when your ticket is ready! (847) 253-4111",
    orderReady:
      "Thuringer Meats: Hi {name}, your order {orderNumber} is cut, weighed ({total}) & READY at 624 Arthur Ave, Arlington Heights! Pay when you pick up. Questions? (847) 253-4111",
    deliveryEnRoute:
      "Thuringer Meats: Hi {name}, our refrigerated van is on the way to {address} with order {orderNumber} ({total}). See you soon! (847) 253-4111",
  },
  safetyChecklist: {
    privateRepoDone: true,
    ownerAdminPinDone: true,
    domainAutoRenewDone: true,
    holidayHoursChecked: true,
    scaleCalibrationDone: false,
    dailyBackupExported: false,
    updatedAt: null,
    updatedBy: null,
  },
};

export const commsSettings: CommsSettings = {
  sms: { ...DEFAULT_COMMS.sms, ...(savedComms?.sms ?? {}) },
  safetyChecklist: { ...DEFAULT_COMMS.safetyChecklist, ...(savedComms?.safetyChecklist ?? {}) },
};
