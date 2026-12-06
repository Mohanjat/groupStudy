import type { Metadata } from "next";
import { CrewMemberProfilePage } from "@/components/groups/CrewMemberProfilePage";

export const metadata: Metadata = { title: "Crew member profile" };

export default async function Page({ params }: { params: Promise<{ groupId: string; email: string }> }) {
  const { groupId, email } = await params;
  return <CrewMemberProfilePage groupId={groupId} memberEmail={decodeURIComponent(email)} />;
}
