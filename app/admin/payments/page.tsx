"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  query,
  orderBy,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";

type Payment = {
  id: string;
  email: string;
  crypto: string;
  network?: string;
  transaction_hash: string;
  status: string;
  created_at?: string;
};

export default function PaymentsPage() {
  const router = useRouter();

  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/login");
        return;
      }

      try {
        const adminRef = doc(db, "admin_users", user.uid);
        const adminSnap = await getDoc(adminRef);

        if (!adminSnap.exists()) {
          await auth.signOut();
          router.replace("/login");
          return;
        }

        await loadPayments();
      } catch (error) {
        console.error("Admin verification error:", error);
        alert("Unable to verify administrator access.");
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  async function loadPayments() {
    try {
      const paymentsQuery = query(
        collection(db, "payment_submissions"),
        orderBy("created_at", "desc")
      );

      const snapshot = await getDocs(paymentsQuery);

      const paymentList = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      })) as Payment[];

      setPayments(paymentList);
    } catch (error) {
      console.error("Payment loading error:", error);
      alert("Unable to load payments. Check Firestore permissions.");
    } finally {
      setLoading(false);
    }
  }

  async function updatePayment(id: string, status: string) {
    try {
      await updateDoc(
        doc(db, "payment_submissions", id),
        { status }
      );

      alert("Payment status updated successfully!");

      await loadPayments();
    } catch (error) {
      console.error("Payment update error:", error);
      alert("Unable to update payment status.");
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 text-white p-8">
        Loading payments...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-3xl mx-auto">

        <h1 className="text-3xl font-bold mb-2">
          Payment Management
        </h1>

        <p className="text-slate-400 mb-8">
          Review customer cryptocurrency payments.
        </p>

        {payments.length === 0 && (
          <p className="text-slate-400">
            No payment submissions yet.
          </p>
        )}

        <div className="space-y-5">
          {payments.map((payment) => (
            <div
              key={payment.id}
              className="bg-slate-900 border border-slate-700 rounded-xl p-5"
            >
              <p className="mb-2">
                <strong>Email:</strong> {payment.email}
              </p>

              <p className="mb-2">
                <strong>Crypto:</strong> {payment.crypto}
              </p>

              <p className="mb-2">
                <strong>Network:</strong> {payment.network || "TRC20"}
              </p>

              <p className="mb-3 break-all">
                <strong>Transaction:</strong>{" "}
                {payment.transaction_hash}
              </p>

              <p className="mb-4">
                <strong>Status:</strong>{" "}
                <span className={
                  payment.status === "approved"
                    ? "text-green-400"
                    : payment.status === "rejected"
                    ? "text-red-400"
                    : "text-yellow-400"
                }>
                  {payment.status}
                </span>
              </p>

              {payment.status === "pending" && (
                <div className="flex gap-3">

                  <button
                    onClick={() =>
                      updatePayment(payment.id, "approved")
                    }
                    className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded-lg"
                  >
                    Approve
                  </button>

                  <button
                    onClick={() =>
                      updatePayment(payment.id, "rejected")
                    }
                    className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg"
                  >
                    Reject
                  </button>

                </div>
              )}
            </div>
          ))}
        </div>

      </div>
    </main>
  );
}
