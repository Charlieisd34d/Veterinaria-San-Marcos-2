export default function MapaEmbebido({ url, textoAlternativo }) {
  return (
    <iframe
      title={textoAlternativo}
      src={url}
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
    ></iframe>
  );
}
