/** A non-placeholder image link qualifies for the illustrated view, without
 * implying that the source is reachable or its license has been verified. */
export const BREED_IMAGE_PLACEHOLDER = '/brand/breed-placeholder.svg';

export const hasBreedImage = (src?: string): boolean => {
  const value = src?.trim();
  if (!value) return false;
  return !value.includes('breed-placeholder');
};
