import ParticipantTrendChart from '../shared/ParticipantTrendChart';

// Section desktop (dipindah apa adanya dari HomePage lama)
export default function TrendSection() {
  return (
    <>
      {/* 5. TREN SISWA */}
      <section id="tren-peserta" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <ParticipantTrendChart />
      </section>
    </>
  );
}
