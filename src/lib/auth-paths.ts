export const protectedPaths=["/practice","/session","/mock","/drill","/review","/history","/analytics","/rooms"];
export function needsAuth(path:string){return protectedPaths.some(p=>path===p||path.startsWith(p+"/"));}
export function safeNext(value:string|null|undefined){if(!value||!value.startsWith("/")||value.startsWith("//")||/[\\\r\n]/.test(value))return "/";try{const u=new URL(value,"https://local.invalid");return u.origin==="https://local.invalid"&&u.pathname!=="/account" ? u.pathname+u.search+u.hash:"/";}catch{return "/";}}
export function signInPath(path:string){return `/account?next=${encodeURIComponent(safeNext(path))}`;}
