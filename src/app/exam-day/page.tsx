
import { T } from "@/components/features/LanguageProvider";
import ExamChecklist from "@/components/features/ExamChecklist";
export default function Page(){return <div className="page"><header className="form-head"><p className="control"><T text="PRINTABLE · SAVED ON THIS DEVICE"/></p><h1><T text="Exam-day checklist"/></h1><p><T text="Prepare your documents, plan your route, and read the official instructions."/></p></header><ExamChecklist/></div>;}
