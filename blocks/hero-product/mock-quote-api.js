export const quoteFields = {
  name: {
    pattern: /^\p{L}[\p{L}\p{M} .’'-]{0,79}$/u,
    error: 'Enter your name using up to 80 characters.',
  },
  mobile: {
    pattern: /^(?:[6-9]\d{9})?$/,
    error: 'Enter a 10-digit Indian mobile number starting with 6, 7, 8 or 9.',
  },
  pincode: {
    pattern: /^[1-9]\d{5}$/,
    error: 'Enter a 6-digit PIN code that does not start with zero.',
  },
};

/** Accepts a quote payload and simulates an API response in the browser. */
export default async function submitQuote(payload) {
  const valid = payload?.consent === true && Object.entries(quoteFields).every(
    ([key, { pattern }]) => {
      const value = key === 'mobile' && payload.mobile === undefined ? '' : payload[key];
      return typeof value === 'string' && pattern.test(value);
    },
  );
  return Response.json({ accepted: valid }, { status: valid ? 202 : 422 });
}
