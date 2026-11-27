import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function Home() {
  const session = await getSession();

  if (session) {
    if (session.peran === "super_admin") redirect("/sa");
    if (session.peran === "admin")       redirect("/admin");
    redirect("/pemilih");
  }

  redirect("/login");
}