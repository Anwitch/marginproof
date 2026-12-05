// Prototype: hands a promo typed on Home to /check during client navigation; a URL param would need Suspense here.
let pending: string | null = null;

export const setPendingPrompt = (text: string) => {
  pending = text;
};

/** Read without consuming (safe inside a useState initializer, which React may call twice). */
export const peekPendingPrompt = () => pending;

export const clearPendingPrompt = () => {
  pending = null;
};
