"use client";

import { useEffect, useState } from "react";

export default function DataDeletionStatusPage() {
  const [code, setCode] = useState("");
  useEffect(() => setCode(new URLSearchParams(window.location.search).get("code") ?? ""), []);
  return <main style={{ maxWidth: 680, margin: "60px auto", padding: 24, lineHeight: 1.7 }}>
    <h1>Data deletion completed</h1>
    <p>The Meta authorization and its selected Relay connections were removed.</p>
    {code && <p>Confirmation code: <code>{code}</code></p>}
  </main>;
}
