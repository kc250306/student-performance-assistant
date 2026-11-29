import SubNav from "@/components/SubNav";

export const metadata = { title: "Faculty" };

export default function FacultyLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="page-head" style={{ marginBottom: 28 }}>
        <div>
          <h1>Faculty</h1>
          <p className="sub">How the class is doing, who needs help, and plans waiting for your sign-off.</p>
        </div>
      </div>
      <SubNav items={[
        { href: "/faculty", label: "Class overview" },
        { href: "/faculty/students", label: "Students to watch" },
        { href: "/faculty/reviews", label: "Plans to review" },
      ]} />
      {children}
    </>
  );
}
