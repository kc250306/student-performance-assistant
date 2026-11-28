import { getDataset } from "@/lib/data";
import { analyzeAll } from "@/lib/analysis";
import { toRow } from "@/lib/rows";
import StudentTable from "@/components/StudentTable";

export const dynamic = "force-dynamic";

export default async function StudentsPage() {
  const all = analyzeAll(await getDataset());
  return (
    <>
      <div className="page-head">
        <div><h1>Students</h1><p className="sub">Select a student to open their dashboard. Click a column to sort.</p></div>
      </div>
      <StudentTable rows={all.map(toRow)} />
    </>
  );
}
