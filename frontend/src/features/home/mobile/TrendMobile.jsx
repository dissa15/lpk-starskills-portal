import ParticipantTrendChart from '../shared/ParticipantTrendChart';

/** Tren siswa (mobile): grafik yang sama dengan desktop, versi ringkas. */
export default function TrendMobile() {
  return (
    <section id="tren-peserta" className="px-4 py-10">
      <ParticipantTrendChart variant="mobile" />
    </section>
  );
}
