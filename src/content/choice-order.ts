/**
 * Choices that refer to their position ("(A) …", "None of these", "No error",
 * "Cannot be determined") must stay in printed order; all other choices are
 * shuffled for each practice set.
 */
export const KEEP_ORDER =
  /^\([A-E]\)|^none of|^no error|^walang mali|^all of the|^both |^cannot be determined|^hindi binanggit/i;

export const keepsOrder = (choices: string[]) => choices.some((c) => KEEP_ORDER.test(c.trim()));
