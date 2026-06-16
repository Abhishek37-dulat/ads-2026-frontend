export default function PrivacyPage() {
  return <main style={{ maxWidth: 760, margin: "60px auto", padding: 24, lineHeight: 1.7 }}>
    <h1>Privacy Policy</h1>
    <p>Relay connects advertising accounts only after a user explicitly authorizes access through the provider&apos;s OAuth screen.</p>
    <p>Provider access tokens are encrypted at rest. Advertising accounts, campaigns, creatives, and analytics are isolated to the user&apos;s workspace and are not sold.</p>
    <p>Users can remove a connected account from Relay at any time. Disconnecting the final account removes the associated provider authorization.</p>
    <p>This operational draft must be replaced or approved by the service operator&apos;s legal counsel before the Meta application is made public.</p>
  </main>;
}
