"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function PaymentsPage() {
  const router = useRouter();
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadPayments() {
    const { data: userData } = await supabase.auth.getUser();

    if (!userData.user) {
      router.replace("/login");
      return;
    }

    const { data: admin } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", userData.user.id)
      .maybeSingle();

    if (!admin) {
      await supabase.auth.signOut();
      router.replace("/login");
      return;
    }

    const { data, error } = await supabase
      .from("payment_submissions")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      alert(error.message);
    } else {
      setPayments(data || []);
    }

    setLoading(false);
  }

  async function updatePayment(id: string, status: string) {
    const { error } = await supabase
      .from("payment_submissions")
      .update({ status })
      .eq("id", id);

    if (error) {
      alert(error.message);
      return;
    }

    alert("Payment status updated!");
    loadPayments();
  }

  useEffect(() => {
    loadPayments();
  }, []);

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

              <p className="mb-3 break-all">
                <strong>Transaction:</strong>{" "}
                {payment.transaction_hash}
              </p>

              <p className="mb-4">
                <strong>Status:</strong>{" "}
                <span className="text-yellow-400">
                  {payment.status}
                </span>
              </p>

              {payment.status === "pending" && (
                <div className="flex gap-3">
                  <button
                    onClick={() =>
                      updatePayment(payment.id, "approved")
                    }
                    className="bg-green-600 px-4 py-2 rounded-lg"
                  >
                    Approve
                  </button>

                  <button
                    onClick={() =>
                      updatePayment(payment.id, "rejected")
                    }
                    className="bg-red-600 px-4 py-2 rounded-lg"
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
