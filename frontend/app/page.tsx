import { redirect } from "next/navigation";

// Sign-in abhi nahi — seedha dashboard
export default function Home() {
  redirect("/dashboard");
}
