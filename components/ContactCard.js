import Link from "next/link";
import React from "react";

function ContactCard({ chaplain, chapTel, moderator, modTel }) {
  return (
    <div className="mt-8 border border-primary/15 bg-white p-6">
      <h3 className="text-xl font-bold text-primary mb-4">
        Contact Information
      </h3>
      <div className="space-y-2 text-gray-600">
        <p>
          <strong>{chaplain}</strong>
          <br />
          <Link href={`tel:${chapTel}`} className="hover:text-primary underline underline-offset-4">
            {chapTel}
          </Link>
        </p>
        <p>
          <strong>{moderator}</strong>
          <br />
          <Link href={`tel:${modTel}`} className="hover:text-primary underline underline-offset-4">
            {modTel}
          </Link>
        </p>
      </div>
    </div>
  );
}

export default ContactCard;
