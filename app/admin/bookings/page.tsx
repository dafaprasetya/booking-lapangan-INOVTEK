import type { Metadata } from "next";

import { BookingsManager } from "@/components/bookings-manager";
import { expireOverduePending, listBookings } from "@/lib/db/bookings";

export const metadata: Metadata = { title: "Booking" };
export const dynamic = "force-dynamic";

export default async function AdminBookingsPage() {
  // Bersihkan pending kedaluwarsa agar status tampil akurat.
  await expireOverduePending();
  const bookings = (await listBookings()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-bold">Booking</h1>
      <p className="mt-1 text-muted">
        Cari berdasarkan nomor booking, lalu approve atau reject.
      </p>
      <div className="mt-6">
        <BookingsManager bookings={bookings} />
      </div>
    </div>
  );
}
