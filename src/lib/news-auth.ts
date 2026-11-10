import { timingSafeEqual } from "node:crypto";
export function refreshAuthorized(header:string|null,secret:string|undefined):boolean {
  if(!secret || !header) return false;
  const supplied=Buffer.from(header), expected=Buffer.from(`Bearer ${secret}`);
  return supplied.length===expected.length && timingSafeEqual(supplied,expected);
}
