import { GroupDetailPage } from "@/components/groups/GroupDetailPage";
export default async function GroupPage({ params }: { params: Promise<{ groupId: string }> }) { const { groupId } = await params; return <GroupDetailPage groupId={groupId} />; }
