import ProtectedShell from "@/components/account/ProtectedShell";
export default function Layout({children}:{children:React.ReactNode}){return <ProtectedShell path="/analytics">{children}</ProtectedShell>;}
