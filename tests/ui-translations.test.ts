import { expect,it } from "vitest";
import ts from "typescript";
import { readdirSync,readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { filipino } from "../src/lib/translations";
import { translate } from "../src/components/features/LanguageProvider";
it("covers every static or conditional UI string in T, including server-rendered pages",()=>{
 const texts=new Set<string>();
 function collect(e:ts.Expression|undefined){if(!e)return;if(ts.isStringLiteral(e)||ts.isNoSubstitutionTemplateLiteral(e))texts.add(e.text.trim());else if(ts.isConditionalExpression(e)){collect(e.whenTrue);collect(e.whenFalse);}else if(ts.isBinaryExpression(e)){collect(e.left);collect(e.right);}else if(ts.isParenthesizedExpression(e))collect(e.expression);}
 function scan(dir:string){for(const entry of readdirSync(dir,{withFileTypes:true})){const path=join(dir,entry.name);if(entry.isDirectory())scan(path);else if(path.endsWith(".tsx")){const source=ts.createSourceFile(path,readFileSync(path,"utf8"),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);function walk(n:ts.Node){if((ts.isJsxSelfClosingElement(n)||ts.isJsxOpeningElement(n))&&n.tagName.getText(source)==="T")for(const a of n.attributes.properties)if(ts.isJsxAttribute(a)&&a.name.getText(source)==="text"&&a.initializer)collect(ts.isJsxExpression(a.initializer)?a.initializer.expression:a.initializer);ts.forEachChild(n,walk);}walk(source);}}}
 scan(fileURLToPath(new URL("../src",import.meta.url)));
 const missing=[...texts].filter(text=>/[a-z]{2}/i.test(text)&&!filipino[text]);expect(missing).toEqual([]);
});
it("localizes dynamic notices without changing user names, counts or links",()=>{
 expect(translate("Resend available in 42 seconds.","fil")).toBe("Maaaring humiling muli sa loob ng 42 segundo.");
 expect(translate("Showing 2 opted-in members for sample school.","fil")).toBe("Ipinapakita ang 2 kusang sumaling kasapi ng sample school.");
 expect(translate("Share this link: https://kayamoto.vercel.app/daily","fil")).toBe("Ibahagi ang link na ito: https://kayamoto.vercel.app/daily");
 expect(translate("3 hours 10 minutes","fil")).toBe("3 oras 10 minuto");
 expect(translate("CSC official original headline","fil")).toBe("CSC official original headline");
});
