export const OTP_PROVIDER = Symbol('OTP_PROVIDER');

export interface OtpProvider {
  /** Deliver the OTP to the given phone. Must throw on hard delivery failure. */
  send(phone: string, code: string): Promise<void>;
  readonly channel: string;
}
