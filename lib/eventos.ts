export function contar(tipo: "visita" | "orcamento" | "whatsapp") {
  void fetch("/api/jack/evento", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-jack": "1" },
    body: JSON.stringify({ tipo }),
    keepalive: true,
  }).catch(() => {});
}
