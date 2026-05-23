import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "create", type: "function", stateMutability: "nonpayable", inputs: [{ name: "message", type: "string" }, { name: "recipient", type: "address" }, { name: "unlockAt", type: "uint256" }, { name: "hint", type: "string" }], outputs: [] },
  { name: "peek", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "author", type: "address" }, { name: "recipient", type: "address" }, { name: "unlockAt", type: "uint256" }, { name: "opened", type: "bool" }, { name: "createdAt", type: "uint256" }, { name: "hint", type: "string" }, { name: "canRead", type: "bool" }] },
  { name: "readMessage", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "string" }] },
  { name: "getMyCapsuleIds", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "getReceivedIds", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "total", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#60a5fa";

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"browse" | "create">("browse");
  const [message, setMessage] = useState("");
  const [hint, setHint] = useState("");
  const [recipient, setRecipient] = useState("");
  const [days, setDays] = useState(7);
  const [peekId, setPeekId] = useState("");
  const [peekData, setPeekData] = useState<any>(null);
  const [readMsg, setReadMsg] = useState("");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: totalData } = useReadContract({ address: ADDR, abi: ABI, functionName: "total" });
  const { data: myIds, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyCapsuleIds", query: { enabled: !!address } });
  const { data: rxIds } = useReadContract({ address: ADDR, abi: ABI, functionName: "getReceivedIds", query: { enabled: !!address } });
  const { data: peekResult } = useReadContract({ address: ADDR, abi: ABI, functionName: "peek", args: peekId ? [BigInt(peekId)] : undefined, query: { enabled: !!peekId } });
  const { data: readResult } = useReadContract({ address: ADDR, abi: ABI, functionName: "readMessage", args: peekId && (peekResult as any)?.[6] ? [BigInt(peekId)] : undefined, query: { enabled: !!peekId && !!(peekResult as any)?.[6] } });

  useEffect(() => { if (isSuccess) { refetch(); setMessage(""); setHint(""); setRecipient(""); setTxHash(undefined); setTab("browse"); } }, [isSuccess]);
  useEffect(() => { if (peekResult) setPeekData(peekResult); }, [peekResult]);
  useEffect(() => { if (readResult) setReadMsg(readResult as string); }, [readResult]);

  function doCreate() {
    const unlockAt = BigInt(Math.floor(Date.now() / 1000) + days * 86400);
    const to = recipient && recipient.startsWith("0x") ? recipient as `0x${string}` : "0x0000000000000000000000000000000000000000" as `0x${string}`;
    writeContract({ address: ADDR, abi: ABI, functionName: "create", args: [message, to, unlockAt, hint] }, { onSuccess: (h) => setTxHash(h) });
  }

  const sentIds = (myIds as any) ?? [];
  const receivedIds = (rxIds as any) ?? [];
  const totalNum = Number(totalData ?? 0);

  function CountdownTimer({ unlockAt }: { unlockAt: number }) {
    const now = Math.floor(Date.now() / 1000);
    const diff = unlockAt - now;
    if (diff <= 0) return <span style={{ color: "#4ade80" }}>Unlocked</span>;
    const d = Math.floor(diff / 86400), h = Math.floor((diff % 86400) / 3600);
    return <span style={{ color: "#f97316" }}>{d}d {h}h locked</span>;
  }

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🏛️ EchoVault</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{totalNum} capsules sealed</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["browse", "create"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: "8px", borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: tab === t ? "#fff" : "#94a3b8", fontWeight: 600, fontSize: 13, textTransform: "capitalize" }}>
              {t === "browse" ? "Browse Capsules" : "Seal New"}
            </button>
          ))}
        </div>

        {tab === "browse" && (
          <div>
            <div style={{ background: "#1e293b", borderRadius: 12, padding: 16, marginBottom: 16 }}>
              <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Peek by ID</div>
              <div style={{ display: "flex", gap: 8 }}>
                <input value={peekId} onChange={e => { setPeekId(e.target.value); setPeekData(null); setReadMsg(""); }} placeholder="Capsule ID" type="number" min="0" style={{ flex: 1, background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "8px 12px", color: "#e2e8f0", fontSize: 13 }} />
              </div>
              {peekData && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ display: "grid", gap: 6, fontSize: 12 }}>
                    <div style={{ color: "#64748b" }}>Author: <span style={{ color: ACCENT }}>{shortAddr(peekData[0])}</span></div>
                    <div style={{ color: "#64748b" }}>Recipient: <span style={{ color: "#e2e8f0" }}>{peekData[1] === "0x0000000000000000000000000000000000000000" ? "Public" : shortAddr(peekData[1])}</span></div>
                    <div style={{ color: "#64748b" }}>Status: <CountdownTimer unlockAt={Number(peekData[2])} /></div>
                    {peekData[5] && <div style={{ color: "#64748b" }}>Hint: <span style={{ color: "#fbbf24" }}>"{peekData[5]}"</span></div>}
                    {peekData[4] && <div style={{ color: "#64748b" }}>Sealed: <span style={{ color: "#e2e8f0" }}>{formatDistanceToNow(Number(peekData[4]))}</span></div>}
                  </div>
                  {peekData[6] && !readMsg && <div style={{ marginTop: 10, color: "#4ade80", fontSize: 13 }}>Loading message...</div>}
                  {readMsg && (
                    <div style={{ marginTop: 10, background: "#0f172a", borderRadius: 8, padding: 12, borderLeft: `3px solid ${ACCENT}` }}>
                      <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4 }}>Message:</div>
                      <div style={{ color: "#e2e8f0", fontSize: 14 }}>{readMsg}</div>
                    </div>
                  )}
                </div>
              )}
            </div>
            {address && (
              <div>
                <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Your sent capsules: [{sentIds.map((id: bigint) => id.toString()).join(", ") || "none"}]</div>
                <div style={{ color: "#94a3b8", fontSize: 13 }}>Received capsules: [{receivedIds.map((id: bigint) => id.toString()).join(", ") || "none"}]</div>
              </div>
            )}
          </div>
        )}

        {tab === "create" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet to seal a capsule</div>
            ) : (
              <>
                <div style={{ marginBottom: 14 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Message (secret until unlock)</div>
                  <textarea value={message} onChange={e => setMessage(e.target.value)} placeholder="Write your time capsule message..." rows={4} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 14 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Hint (visible before unlock)</div>
                  <input value={hint} onChange={e => setHint(e.target.value)} placeholder="e.g. 'A message about my 2025 goals'" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 14 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Recipient (leave blank for public)</div>
                  <input value={recipient} onChange={e => setRecipient(e.target.value)} placeholder="0x... or leave blank for everyone" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 18 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Unlock after: <span style={{ color: ACCENT }}>{days} days</span></div>
                  <input type="range" min={1} max={365} value={days} onChange={e => setDays(Number(e.target.value))} style={{ width: "100%", accentColor: ACCENT }} />
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#475569" }}>
                    <span>1 day</span><span>1 year</span>
                  </div>
                </div>
                <button onClick={doCreate} disabled={!message || isPending} style={{ width: "100%", padding: 12, background: message ? ACCENT : "#334155", color: "#fff", border: "none", borderRadius: 8, cursor: message ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Sealing..." : isSuccess ? "✅ Sealed!" : "Seal Capsule"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
