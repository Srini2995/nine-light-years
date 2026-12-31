import { LabView } from "@/components/LabView";
import { Top } from "@/components/Top";
import { meta } from "@/lib/site";

export const metadata = meta("/lab", "Lab", "Fly around a black hole and a wormhole, ray traced live in your browser. See how much time slows near the edge.");

export default function LabPage() {
  return (
    <div className="lab">
      <Top here="/lab" />
      <main id="main" style={{ display: "contents" }}><LabView /></main>
    </div>
  );
}
