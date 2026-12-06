import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useIsMobile } from "@/hooks/use-mobile";
import { createGroup } from "@/lib/groups-client";

function CreateGroupForm({ onDone, onCancel }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: () => createGroup({ data: { name: name.trim(), description: description.trim() } }),
    onSuccess: (group) => {
      toast.success(`${group.name} is live. Share the invite code.`);
      onDone();
      router.push(`/groups/${group.id}`);
      void Promise.all([
        queryClient.invalidateQueries({ queryKey: ["groups"] }),
        queryClient.invalidateQueries({ queryKey: ["bootstrap"] }),
      ]).catch(() => {
        toast.error("Crew created, but the crew list could not refresh. Reload the page to update it.");
      });
    },
    onError: (e) => setError(e?.message || "Could not create that crew"),
  });

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim().length < 2) {
          setError("Give the crew a name.");
          return;
        }
        mutation.mutate();
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="group-name">Crew name</Label>
        <Input
          id="group-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="2027 Career Switch Crew"
          maxLength={60}
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="group-desc">What is this crew for?</Label>
        <Textarea
          id="group-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Four friends switching careers, keeping each other honest."
          rows={3}
          maxLength={300}
        />
      </div>
      {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? "Creating…" : "Create crew"}
        </Button>
      </div>
    </form>
  );
}

export function CreateGroupDialog({ open, onOpenChange }) {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Create a crew</DrawerTitle>
          </DrawerHeader>
          <div className="px-4 pb-6">
            <CreateGroupForm onDone={() => onOpenChange(false)} onCancel={() => onOpenChange(false)} />
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create a crew</DialogTitle>
        </DialogHeader>
        <CreateGroupForm onDone={() => onOpenChange(false)} onCancel={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
