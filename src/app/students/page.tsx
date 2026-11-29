import { loadClass } from "@/lib/cohort";
import { toRow } from "@/lib/rows";
import StudentTable from "@/components/StudentTable";

export const dynamic = "force-dynamic";
export const metadata = { title: "Students" };

export default async function StudentsPage() {
  const { all } = await loadClass();
  return (
    <>
      <div className="page-head">
        <div><h1>Students</h1><p className="sub">Search, filter or sort, then open a student to see their scores and plan.</p></div>
      </div>
      <StudentTable rows={all.map(toRow)} />
    </>
  );
}
