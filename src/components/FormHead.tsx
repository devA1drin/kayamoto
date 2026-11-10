
import { T } from "@/components/features/LanguageProvider";
import { LAST_VERIFIED } from "@/content/sources";

/**
 * Standard form header: a mono control strip ("Form CC-04 · Question bank"),
 * then the title block closed by a double rule. Pages with their own
 * identity (desk, tracks, lessons, results) use custom heads instead.
 */
export default function FormHead({
  form,
  section,
  eyebrow,
  title,
  lede,
  children,
}: {
  form: string;
  section: string;
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  lede?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="form-head">
      <div className="form-head__control">
        <span className="control"><T text=" Form CC-"/>{form}<T text=" · "/>{section}
        </span>
        <span className="control"><T text="Facts rev. "/>{LAST_VERIFIED}</span>
      </div>
      <div className="form-head__body">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1><T text={title}/></h1>
        {lede ? <p className="lede">{lede}</p> : null}
        {children}
      </div>
    </header>
  );
}
