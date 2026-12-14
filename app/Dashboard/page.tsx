"use client";
import { useEffect, useMemo, useState } from "react";
import {
  FileText,
  Receipt,
  Plus,
  Printer,
  Save,
  Trash2,
  LayoutDashboard,
  Search,
  ArrowLeftRight,
  ArrowLeft,
} from "lucide-react";
import { SignaturePad } from "@/components/SignaturePad";
import { signOut } from "next-auth/react";
import { Users } from "lucide-react";

type Item = {
  description: string;
  hsn: string;
  qty: number;
  unit: string;
  rate: number;
};
type Doc = {
  _id?: string;
  type: "quotation" | "invoice";
  number: string;
  date: string;
  validUntil: string;
  customerId?: string;
  customerName: string;
  customerAddress: string;
  customerGSTIN: string;
  customerState: string;
  contactPerson: string;
  contactNo: string;
  siteAddress: string;
  signatureDataUrl: string;
  reference: string;
  items: Item[];
  packing: number;
  discount: number;
  taxMode: "intra" | "inter";
  gstRate: number;
  terms: string[];
  notes: string;
};
type Customer = {
  _id: string;
  customerName: string;
  customerGSTIN: string;
  customerAddress: string;
  customerState: string;
  contactPerson: string;
  contactNo: string;
  email: string;
  siteAddress: string;
  isArchived: boolean;
};
const today = () => new Date().toISOString().slice(0, 10);
const blank = (type: "quotation" | "invoice"): Doc => ({
  type,
  number: generateDocumentNumber(type),
  date: today(),
  validUntil: "",
  customerId: "",
  customerName: "",
  customerAddress: "",
  customerGSTIN: "",
  customerState: "Gujarat",
  contactPerson: "",
  contactNo: "",
  siteAddress: "",
  signatureDataUrl: "",
  reference: "",
  items: [{ description: "", hsn: "", qty: 1, unit: "Nos", rate: 0 }],
  packing: 0,
  discount: 0,
  taxMode: "intra",
  gstRate: 18,
  terms:
    type === "quotation"
      ? [
          "Prices and specifications are as mentioned in this quotation.",
          "Delivery / completion schedule will be mutually confirmed.",
          "Payment terms will be as mutually agreed.",
          "This quotation is valid until the date mentioned above.",
        ]
      : [
          "Goods / services once supplied are subject to the agreed terms.",
          "Please make payment as per the agreed credit terms.",
          "Subject to Vadodara jurisdiction.",
        ],
  notes: "",
});
const getFinancialYear = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  const startYear = month >= 3 ? year : year - 1;

  return `${startYear}-${String(startYear + 1).slice(-2)}`;
};

const generateDocumentNumber = (type: "quotation" | "invoice") => {
  const prefix = type === "quotation" ? "QTN" : "INV";
  return `ITW/${prefix}/${getFinancialYear()}/`;
};
const money = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(n || 0);
function words(n: number) {
  if (!n) return "Zero Rupees Only";
  const a = [
      "",
      "One",
      "Two",
      "Three",
      "Four",
      "Five",
      "Six",
      "Seven",
      "Eight",
      "Nine",
      "Ten",
      "Eleven",
      "Twelve",
      "Thirteen",
      "Fourteen",
      "Fifteen",
      "Sixteen",
      "Seventeen",
      "Eighteen",
      "Nineteen",
    ],
    b = [
      "",
      "",
      "Twenty",
      "Thirty",
      "Forty",
      "Fifty",
      "Sixty",
      "Seventy",
      "Eighty",
      "Ninety",
    ];
  const under = (x: number): string =>
    x < 20 ? a[x] : b[Math.floor(x / 10)] + (x % 10 ? " " + a[x % 10] : "");
  const part = (x: number) =>
    x >= 100
      ? a[Math.floor(x / 100)] + " Hundred " + (x % 100 ? under(x % 100) : "")
      : under(x);
  let x = Math.floor(n),
    out = "";
  for (const [v, label] of [
    [10000000, "Crore"],
    [100000, "Lakh"],
    [1000, "Thousand"],
    [1, ""],
  ] as [number, string][]) {
    if (x >= v) {
      const q = Math.floor(x / v);
      out += (out ? " " : "") + part(q) + (label ? " " + label : "");
      x %= v;
    }
  }
  return out + " Rupees Only";
}
export default function Home() {
  const [type, setType] = useState<"quotation" | "invoice">("quotation"),
    [doc, setDoc] = useState<Doc>(blank("quotation")),
    [docs, setDocs] = useState<any[]>([]),
    [tab, setTab] = useState<"create" | "history" | "customers">("create"),
    [search, setSearch] = useState(""),
    [busy, setBusy] = useState(false),
    [msg, setMsg] = useState("");

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerForm, setCustomerForm] = useState({
    customerName: "",
    customerGSTIN: "",
    customerAddress: "",
    customerState: "Gujarat",
    contactPerson: "",
    contactNo: "",
    email: "",
    siteAddress: "",
  });
  const [editingCustomerId, setEditingCustomerId] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  const totals = useMemo(() => {
    const subtotal = doc.items.reduce(
        (s, i) => s + (Number(i.qty) || 0) * (Number(i.rate) || 0),
        0,
      ),
      taxable = Math.max(
        0,
        subtotal + (Number(doc.packing) || 0) - (Number(doc.discount) || 0),
      ),
      tax = (taxable * (Number(doc.gstRate) || 0)) / 100;
    return {
      subtotal,
      taxable,
      cgst: doc.taxMode === "intra" ? tax / 2 : 0,
      sgst: doc.taxMode === "intra" ? tax / 2 : 0,
      igst: doc.taxMode === "inter" ? tax : 0,
      total: taxable + tax,
    };
  }, [doc]);
  const update = (k: keyof Doc, v: any) => setDoc((d) => ({ ...d, [k]: v }));
  const load = async () => {
    try {
      const r = await fetch("/api/documents");
      setDocs(await r.json());
    } catch {
      setMsg("Could not load records. Check MongoDB connection.");
    }
  };
  useEffect(() => {
    load();
    loadCustomers(false);
  }, []);
  const newDoc = async (t: "quotation" | "invoice") => {
    setType(t);
    setDoc(blank(t));
    setTab("create");
    setMsg("");
  };
  const save = async () => {
    setBusy(true);
    setMsg("");
    try {
      const payload = {
        ...doc,
        items: doc.items.map((i) => ({
          ...i,
          amount: (Number(i.qty) || 0) * (Number(i.rate) || 0),
        })),
        ...totals,
        amountWords: words(totals.total),
      };
      const r = await fetch(
        doc._id ? "/api/documents/" + doc._id : "/api/documents",
        {
          method: doc._id ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Save failed");
      setDoc((d) => ({ ...d, _id: data._id }));
      setMsg(
        `${type === "quotation" ? "Quotation" : "Invoice"} saved successfully.`,
      );
      load();
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  };
  const openDoc = async (id: string) => {
    const r = await fetch("/api/documents/" + id);
    const d = await r.json();
    setDoc({ ...blank(d.type), ...d });
    setType(d.type);
    setTab("create");
  };
  const convert = () => {
    setDoc((d) => ({
      ...d,
      _id: undefined,
      type: "invoice",
      number: "",
      date: today(),
      validUntil: "",
    }));
    setType("invoice");
    setMsg("Converted draft. Assign a new invoice number before saving.");
  };

  const loadCustomers = async (archived = false) => {
    try {
      const r = await fetch(`/api/customers?archived=${archived}`);
      const data = await r.json();

      if (!r.ok) throw new Error(data.error || "Could not load customers");

      setCustomers(data);
    } catch (error: any) {
      setMsg(error.message);
    }
  };

  const resetCustomerForm = () => {
    setCustomerForm({
      customerName: "",
      customerGSTIN: "",
      customerAddress: "",
      customerState: "Gujarat",
      contactPerson: "",
      contactNo: "",
      email: "",
      siteAddress: "",
    });
    setEditingCustomerId("");
  };

  const saveCustomer = async () => {
    try {
      if (!customerForm.customerName.trim()) {
        setMsg("Customer name is required.");
        return;
      }

      const url = editingCustomerId
        ? `/api/customers/${editingCustomerId}`
        : "/api/customers";

      const r = await fetch(url, {
        method: editingCustomerId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(customerForm),
      });

      const data = await r.json();

      if (!r.ok) throw new Error(data.error || "Customer save failed");

      setMsg("Customer saved successfully.");
      resetCustomerForm();
      await loadCustomers(showArchived);
    } catch (error: any) {
      setMsg(error.message);
    }
  };

  const editCustomer = (customer: Customer) => {
    setCustomerForm({
      customerName: customer.customerName || "",
      customerGSTIN: customer.customerGSTIN || "",
      customerAddress: customer.customerAddress || "",
      customerState: customer.customerState || "Gujarat",
      contactPerson: customer.contactPerson || "",
      contactNo: customer.contactNo || "",
      email: customer.email || "",
      siteAddress: customer.siteAddress || "",
    });

    setEditingCustomerId(customer._id);
    setMsg("");
  };

  const archiveCustomer = async (id: string) => {
    if (!window.confirm("Archive this customer?")) return;

    try {
      const r = await fetch(`/api/customers/${id}`, {
        method: "DELETE",
      });

      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Could not archive customer");

      setMsg("Customer archived successfully.");
      await loadCustomers(showArchived);
    } catch (error: any) {
      setMsg(error.message);
    }
  };

  const selectCustomer = (customerId: string) => {
    const customer = customers.find((c) => c._id === customerId);

    if (!customerId || !customer) {
      setDoc((d) => ({
        ...d,
        customerId: "",
        customerName: "",
        customerGSTIN: "",
        customerAddress: "",
        customerState: "Gujarat",
        contactPerson: "",
        contactNo: "",
        siteAddress: "",
      }));
      return;
    }

    setDoc((d) => ({
      ...d,
      customerId: customer._id,
      customerName: customer.customerName,
      customerGSTIN: customer.customerGSTIN || "",
      customerAddress: customer.customerAddress || "",
      customerState: customer.customerState || "Gujarat",
      contactPerson: customer.contactPerson || "",
      contactNo: customer.contactNo || "",
      siteAddress: customer.siteAddress || "",
    }));
  };
  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand">
          <img src="/itw-logo.png" />
          <div>
            <b>INDIAN TIN WORKS</b>
            <small>DOCUMENT DESK</small>
          </div>
        </div>
        <div className="navlabel">WORKSPACE</div>
        <button
          className={tab === "create" ? "nav active" : "nav"}
          onClick={() => setTab("create")}
        >
          <LayoutDashboard size={18} /> Create document
        </button>
        <button
          className={tab === "history" ? "nav active" : "nav"}
          onClick={() => {
            setTab("history");
            load();
          }}
        >
          <FileText size={18} /> Document history
        </button>
        <button
          className={tab === "customers" ? "nav active" : "nav"}
          onClick={() => {
            setTab("customers");
            setMsg("");
            resetCustomerForm();
            setShowArchived(false);
            loadCustomers(false);
          }}
        >
          <Users size={18} /> Customers
        </button>
        <div className="sidefoot">
          <span className="dot" /> MongoDB document workspace
          <br />
          <small>GST-ready • Print-ready • A4</small>
        </div>
      </aside>
      <section className="main">
        <header className="topbar">
          <div>
            <span className="eyebrow">INDIAN TIN WORKS / BUSINESS OFFICE</span>
            <h1>
              {tab === "history" ? "Document history" : "Documents workspace"}
            </h1>
          </div>
          <div className="top-actions">
            <button className="outline" onClick={() => newDoc("quotation")}>
              <Plus size={16} /> New quotation
            </button>
            <button className="primary" onClick={() => newDoc("invoice")}>
              <Plus size={16} /> New invoice
            </button>
            <button
              type="button"
              className="primary"
              onClick={() => {
                resetCustomerForm();
                setTab("customers");
              }}
            >
              <Plus size={16} /> Add New Customer
            </button>
            <button
              className="outline"
              onClick={() => signOut({ callbackUrl: "/" })}
            >
              <ArrowLeft size={16} />
              Logout
            </button>
          </div>
        </header>
        {tab === "customers" ? (
          <div className="panel formpanel">
            <div className="panelhead">
              <div>
                <h2>Customer Management</h2>
                <p>Save and manage your ITW customers.</p>
              </div>
              <button
                className="outline"
                onClick={() => {
                  resetCustomerForm();
                  setMsg("");
                }}
              >
                <Plus size={16} /> New customer
              </button>
            </div>

            <div className="formgrid">
              <label>
                Customer / Company name *
                <input
                  value={doc.customerName}
                  onChange={(e) => update("customerName", e.target.value)}
                  placeholder="Customer legal name"
                />
              </label>

              <label>
                GSTIN
                <input
                  value={customerForm.customerGSTIN}
                  onChange={(e) =>
                    setCustomerForm({
                      ...customerForm,
                      customerGSTIN: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder="15-character GSTIN"
                />
              </label>

              <label className="wide">
                Billing Address
                <textarea
                  value={customerForm.customerAddress}
                  onChange={(e) =>
                    setCustomerForm({
                      ...customerForm,
                      customerAddress: e.target.value,
                    })
                  }
                />
              </label>

              <label>
                State
                <input
                  value={customerForm.customerState}
                  onChange={(e) =>
                    setCustomerForm({
                      ...customerForm,
                      customerState: e.target.value,
                    })
                  }
                />
              </label>

              <label>
                Contact Person
                <input
                  value={customerForm.contactPerson}
                  onChange={(e) =>
                    setCustomerForm({
                      ...customerForm,
                      contactPerson: e.target.value,
                    })
                  }
                />
              </label>

              <label>
                Contact Number
                <input
                  value={customerForm.contactNo}
                  onChange={(e) =>
                    setCustomerForm({
                      ...customerForm,
                      contactNo: e.target.value,
                    })
                  }
                />
              </label>

              <label>
                Email
                <input
                  type="email"
                  value={customerForm.email}
                  onChange={(e) =>
                    setCustomerForm({
                      ...customerForm,
                      email: e.target.value,
                    })
                  }
                />
              </label>

              <label className="wide">
                Site / Delivery Address
                <textarea
                  value={customerForm.siteAddress}
                  onChange={(e) =>
                    setCustomerForm({
                      ...customerForm,
                      siteAddress: e.target.value,
                    })
                  }
                />
              </label>
            </div>

            <div className="savebar">
              <button className="outline" onClick={resetCustomerForm}>
                Clear
              </button>
              <button className="primary" onClick={saveCustomer}>
                <Save size={16} />
                {editingCustomerId ? "Update Customer" : "Save Customer"}
              </button>
            </div>

            {msg && <p className="message">{msg}</p>}

            <div className="sectionline">
              <h3>Saved Customers</h3>
              <button
                className="outline small"
                onClick={() => {
                  const next = !showArchived;
                  setShowArchived(next);
                  loadCustomers(next);
                }}
              >
                {showArchived ? "Show Active" : "Show Archived"}
              </button>
            </div>

            <input
              placeholder="Search customer name, GSTIN or phone..."
              value={customerSearch}
              onChange={(e) => setCustomerSearch(e.target.value)}
            />

            <div className="tablewrap">
              <table>
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>GSTIN</th>
                    <th>Contact</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {customers
                    .filter((c) =>
                      `${c.customerName} ${c.customerGSTIN} ${c.contactNo}`
                        .toLowerCase()
                        .includes(customerSearch.toLowerCase()),
                    )
                    .map((c) => (
                      <tr key={c._id}>
                        <td>{c.customerName}</td>
                        <td>{c.customerGSTIN || "—"}</td>
                        <td>{c.contactNo || "—"}</td>
                        <td>
                          <button
                            className="textbtn"
                            onClick={() => editCustomer(c)}
                          >
                            Edit
                          </button>

                          {!c.isArchived && (
                            <button
                              className="textbtn"
                              onClick={() => archiveCustomer(c._id)}
                            >
                              Archive
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>

              {!customers.length && (
                <div className="empty">No customers found.</div>
              )}
            </div>
          </div>
        ) : tab === "history" ? (
          <div className="panel history">
            <div className="panelhead">
              <div>
                <h2>Saved documents</h2>
                <p>
                  Search and reopen previously saved quotations and invoices.
                </p>
              </div>
              <div className="search">
                <Search size={16} />
                <input
                  placeholder="Search customer or number"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <div className="tablewrap">
              <table>
                <thead>
                  <tr>
                    <th>DOCUMENT</th>
                    <th>NUMBER</th>
                    <th>CUSTOMER</th>
                    <th>DATE</th>
                    <th>AMOUNT</th>
                    <th>STATUS</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {docs
                    .filter((d) =>
                      (d.customerName + " " + d.number)
                        .toLowerCase()
                        .includes(search.toLowerCase()),
                    )
                    .map((d) => (
                      <tr key={d._id}>
                        <td>
                          <span className="typepill">
                            {d.type === "quotation"
                              ? "QUOTATION"
                              : "TAX INVOICE"}
                          </span>
                        </td>
                        <td>{d.number}</td>
                        <td>{d.customerName}</td>
                        <td>{d.date}</td>
                        <td>{money(d.total)}</td>
                        <td>
                          <span className="status">{d.status || "Saved"}</span>
                        </td>
                        <td>
                          <button
                            className="textbtn"
                            onClick={() => openDoc(d._id)}
                          >
                            Open
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
              {!docs.length && (
                <div className="empty">No documents saved yet.</div>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="doctype">
              <button
                onClick={() => newDoc("quotation")}
                className={type === "quotation" ? "selected" : ""}
              >
                <FileText size={17} /> Quotation
              </button>
              <button
                onClick={() => newDoc("invoice")}
                className={type === "invoice" ? "selected" : ""}
              >
                <Receipt size={17} /> Tax invoice
              </button>
              <span className="doc-hint">
                {type === "quotation"
                  ? "Commercial offer • validity & terms"
                  : "GST tax invoice • customer & tax details"}
              </span>
            </div>
            <div className="editorgrid">
              <div className="panel formpanel">
                <div className="panelhead">
                  <div>
                    <h2>
                      {type === "quotation"
                        ? "Prepare quotation"
                        : "Prepare tax invoice"}
                    </h2>
                    <p>
                      Enter details below. Your printable A4 document updates
                      automatically.
                    </p>
                  </div>
                  <span className="step">01 / DETAILS</span>
                </div>
                <div className="formgrid">
                  <label className="wide">
                    Select Saved Customer
                    <select
                      value={doc.customerId || ""}
                      onChange={(e) => selectCustomer(e.target.value)}
                    >
                      <option value="">Select a customer...</option>

                      {customers
                        .filter((c) => !c.isArchived)
                        .map((c) => (
                          <option key={c._id} value={c._id}>
                            {c.customerName}
                            {c.customerGSTIN ? ` — ${c.customerGSTIN}` : ""}
                          </option>
                        ))}
                    </select>
                  </label>

                  <label>
                    Customer / Company name *
                    <input
                      value={doc.customerName}
                      onChange={(e) => update("customerName", e.target.value)}
                      placeholder="Customer legal name"
                    />
                  </label>

                  <label>
                    {type === "quotation" ? "Quotation" : "Invoice"} number *
                    <input
                      value={doc.number}
                      onChange={(e) => update("number", e.target.value)}
                      placeholder={
                        type === "quotation"
                          ? "ITW/QTN/2026-27/001"
                          : "ITW/INV/2026-27/001"
                      }
                    />
                  </label>
                  <label className="wide">
                    Billing address
                    <textarea
                      value={doc.customerAddress}
                      onChange={(e) =>
                        update("customerAddress", e.target.value)
                      }
                      placeholder="Full billing address"
                    />
                  </label>
                  <label>
                    GSTIN
                    <input
                      value={doc.customerGSTIN}
                      onChange={(e) => update("customerGSTIN", e.target.value)}
                      placeholder="15-character GSTIN"
                    />
                  </label>
                  <label>
                    Customer state
                    <input
                      value={doc.customerState}
                      onChange={(e) => update("customerState", e.target.value)}
                      placeholder="Gujarat"
                    />
                  </label>
                  <label>
                    Document date
                    <input
                      type="date"
                      value={doc.date}
                      onChange={(e) => update("date", e.target.value)}
                    />
                  </label>
                  {type === "quotation" && (
                    <label>
                      Valid until
                      <input
                        type="date"
                        value={doc.validUntil}
                        onChange={(e) => update("validUntil", e.target.value)}
                      />
                    </label>
                  )}
                  <label>
                    Contact person
                    <input
                      value={doc.contactPerson}
                      onChange={(e) => update("contactPerson", e.target.value)}
                      placeholder="Name"
                    />
                  </label>
                  <label>
                    Contact number
                    <input
                      value={doc.contactNo}
                      onChange={(e) => update("contactNo", e.target.value)}
                      placeholder="Phone number"
                    />
                  </label>
                  <label className="wide">
                    Site / delivery address
                    <input
                      value={doc.siteAddress}
                      onChange={(e) => update("siteAddress", e.target.value)}
                      placeholder="Project site or delivery location"
                    />
                  </label>
                  <label className="wide">
                    Reference / subject
                    <input
                      value={doc.reference}
                      onChange={(e) => update("reference", e.target.value)}
                      placeholder="Project, enquiry or PO reference"
                    />
                  </label>
                </div>
                <div className="sectionline">
                  <div>
                    <h3>Items & services</h3>
                    <p>
                      Add fabricated products, labour, ducting or installation.
                    </p>
                  </div>
                  <button
                    className="outline small"
                    onClick={() =>
                      update("items", [
                        ...doc.items,
                        {
                          description: "",
                          hsn: "",
                          qty: 1,
                          unit: "Nos",
                          rate: 0,
                        },
                      ])
                    }
                  >
                    <Plus size={15} /> Add line
                  </button>
                </div>
                <div className="itemshead">
                  <span>DESCRIPTION</span>
                  {type === "invoice" && <span>HSN/SAC</span>}
                  <span>QTY</span>
                  <span>UNIT</span>
                  <span>RATE (₹)</span>
                  <span></span>
                </div>
                {doc.items.map((it, i) => (
                  <div className="itemrow" key={i}>
                    <textarea
                      value={it.description}
                      onChange={(e) =>
                        update(
                          "items",
                          doc.items.map((x, j) =>
                            j === i ? { ...x, description: e.target.value } : x,
                          ),
                        )
                      }
                      placeholder="Enter item description..."
                      rows={3}
                      className="description-textarea"
                    />
                    {type === "invoice" && (
                      <input
                        aria-label="HSN"
                        placeholder="HSN"
                        value={it.hsn}
                        onChange={(e) =>
                          update(
                            "items",
                            doc.items.map((x, j) =>
                              j === i ? { ...x, hsn: e.target.value } : x,
                            ),
                          )
                        }
                      />
                    )}
                    <input
                      aria-label="Quantity"
                      type="number"
                      min="0"
                      value={it.qty}
                      onChange={(e) =>
                        update(
                          "items",
                          doc.items.map((x, j) =>
                            j === i ? { ...x, qty: Number(e.target.value) } : x,
                          ),
                        )
                      }
                    />
                    <select
                      value={it.unit}
                      onChange={(e) =>
                        update(
                          "items",
                          doc.items.map((x, j) =>
                            j === i ? { ...x, unit: e.target.value } : x,
                          ),
                        )
                      }
                    >
                      <option>Nos</option>
                      <option>Sq.ft</option>
                      <option>R.ft</option>
                      <option>Kg</option>
                      <option>Set</option>
                      <option>Job</option>
                      <option>Lot</option>
                    </select>
                    <input
                      aria-label="Rate"
                      type="number"
                      min="0"
                      value={it.rate}
                      onChange={(e) =>
                        update(
                          "items",
                          doc.items.map((x, j) =>
                            j === i
                              ? { ...x, rate: Number(e.target.value) }
                              : x,
                          ),
                        )
                      }
                    />
                    <button
                      className="iconbtn"
                      onClick={() =>
                        update(
                          "items",
                          doc.items.filter((_, j) => j !== i),
                        )
                      }
                      title="Remove item"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
                <div className="sectionline">
                  <div>
                    <h3>Tax & charges</h3>
                    <p>Choose intra-state or inter-state GST treatment.</p>
                  </div>
                </div>
                <div className="formgrid taxgrid">
                  <label>
                    GST treatment
                    <select
                      value={doc.taxMode}
                      onChange={(e) => update("taxMode", e.target.value)}
                    >
                      <option value="intra">
                        Within Gujarat — CGST + SGST
                      </option>
                      <option value="inter">Outside Gujarat — IGST</option>
                    </select>
                  </label>
                  <label>
                    GST rate (%)
                    <select
                      value={doc.gstRate}
                      onChange={(e) =>
                        update("gstRate", Number(e.target.value))
                      }
                    >
                      <option value="0">0%</option>
                      <option value="5">5%</option>
                      <option value="12">12%</option>
                      <option value="18">18%</option>
                      <option value="28">28%</option>
                    </select>
                  </label>
                  <label>
                    Packing / forwarding / carting (₹)
                    <input
                      type="number"
                      value={doc.packing}
                      onChange={(e) =>
                        update("packing", Number(e.target.value))
                      }
                    />
                  </label>
                  <label>
                    Discount (₹)
                    <input
                      type="number"
                      value={doc.discount}
                      onChange={(e) =>
                        update("discount", Number(e.target.value))
                      }
                    />
                  </label>
                </div>
                <div className="sectionline">
                  <div>
                    <h3>Terms & notes</h3>
                    <p>Editable wording appears on the printed document.</p>
                  </div>
                </div>
                <textarea
                  className="termsbox"
                  value={doc.terms.join("\n")}
                  onChange={(e) => update("terms", e.target.value.split("\n"))}
                />
                <label className="notelabel">
                  Additional note
                  <input
                    value={doc.notes}
                    onChange={(e) => update("notes", e.target.value)}
                    placeholder="Optional note"
                  />
                </label>
                <div className="savebar">
                  <div className="sectionline">
                    <div>
                      <h3>Authorized signature</h3>
                      <p>
                        Draw or upload the signature that will appear on this
                        document.
                      </p>
                    </div>
                  </div>

                  <SignaturePad
                    value={doc.signatureDataUrl}
                    onChange={(value) => update("signatureDataUrl", value)}
                  />
                  {msg && <span className="message">{msg}</span>}
                  {type === "quotation" && doc._id && (
                    <button className="outline" onClick={convert}>
                      <ArrowLeftRight size={16} /> Convert to invoice
                    </button>
                  )}
                  <button className="outline" onClick={() => window.print()}>
                    <Printer size={16} /> Print / Save PDF
                  </button>
                  <button className="primary" onClick={save} disabled={busy}>
                    <Save size={16} />
                    {busy ? "Saving…" : "Save to MongoDB"}
                  </button>
                </div>
              </div>
              <div className="previewcol">
                <div className="previewtop">
                  <span>LIVE A4 PREVIEW</span>
                  <span className="live">
                    <i /> LIVE
                  </span>
                </div>
                <article className="paper">
                  <div className="paper-watermark" aria-hidden="true" />
                  <div className="paperhead">
                    <img src="/itw-logo.png" />
                    <div className="company">
                      <b>INDIAN TIN WORKS</b>
                      <strong>
                        {type === "quotation" ? "QUOTATION" : "TAX INVOICE"}
                      </strong>
                      <span>All Types of Sheet Metal Jobs</span>
                      <span>
                        Specialist in Kitchen Duct, Water Gutter & Labour
                        Contractor
                      </span>
                    </div>
                  </div>
                  <div className="accentbar" />
                  <div className="companydetails">
                    <b>
                      Shed No. 1/A/2, Patel Industrial Estate, Opp. Gas Tank,
                      Gajrawadi, Pratapnagar, Vadodara – 390004
                    </b>
                    <span>
                      Gujarat | State Code: 24 | Tel: 8000487117 / 9825318633 /
                      9328887559 / 6353678014
                    </span>
                    <span>
                      indiantinworks2005@gmail.com&nbsp; |
                      &nbsp;www.indiantinworks.in
                    </span>
                  </div>
                  <div className="customerbox">
                    <div>
                      <small>TO / BILL TO</small>
                      <b>{doc.customerName || "Customer / Company Name"}</b>
                      <span>{doc.customerAddress || "Billing address"}</span>
                      <span>GSTIN: {doc.customerGSTIN || "—"}</span>
                      <span>State: {doc.customerState || "—"}</span>
                      {doc.contactPerson && (
                        <span>
                          Attn: {doc.contactPerson} {doc.contactNo}
                        </span>
                      )}
                    </div>
                    <div className="metabox">
                      <span>
                        <small>DOCUMENT NO.</small>
                        <b>{doc.number || "ITW/…"}</b>
                      </span>
                      <span>
                        <small>DATE</small>
                        <b>{doc.date || "—"}</b>
                      </span>
                      {type === "quotation" && (
                        <span>
                          <small>VALID UNTIL</small>
                          <b>{doc.validUntil || "—"}</b>
                        </span>
                      )}
                      <span>
                        <small>REFERENCE</small>
                        <b>{doc.reference || "—"}</b>
                      </span>
                    </div>
                  </div>
                  {doc.siteAddress && (
                    <div className="site">
                      <b>Site / Delivery:</b> {doc.siteAddress}
                    </div>
                  )}
                  <table className="printitems">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Description of product / work</th>
                        {type === "invoice" && <th>HSN/SAC</th>}
                        <th>Qty</th>
                        <th>Rate (₹)</th>
                        <th>Amount (₹)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {doc.items.map((it, i) => (
                        <tr key={i}>
                          <td>{i + 1}</td>
                          <td>{it.description || "—"}</td>
                          {type === "invoice" && <td>{it.hsn || "—"}</td>}
                          <td>
                            {it.qty} {it.unit}
                          </td>
                          <td>{money(it.rate)}</td>
                          <td>{money(it.qty * it.rate)}</td>
                        </tr>
                      ))}
                      {Array.from({
                        length: Math.max(0, 3 - doc.items.length),
                      }).map((_, i) => (
                        <tr key={"blank" + i}>
                          <td>&nbsp;</td>
                          <td></td>
                          <td></td>
                          <td></td>
                          <td></td>
                          <td></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="amountarea">
                    <div className="words">
                      <small>AMOUNT IN WORDS</small>
                      <b>{words(totals.total)}</b>
                      <p>
                        Thank you for your business. We appreciate your enquiry.
                      </p>
                    </div>
                    <div className="summary">
                      <div>
                        <span>Sub total</span>
                        <b>{money(totals.subtotal)}</b>
                      </div>
                      {doc.packing > 0 && (
                        <div>
                          <span>Packing / carting</span>
                          <b>{money(doc.packing)}</b>
                        </div>
                      )}
                      {doc.discount > 0 && (
                        <div>
                          <span>Discount</span>
                          <b>− {money(doc.discount)}</b>
                        </div>
                      )}
                      <div>
                        <span>Taxable value</span>
                        <b>{money(totals.taxable)}</b>
                      </div>
                      {doc.taxMode === "intra" ? (
                        <>
                          <div>
                            <span>CGST @ {doc.gstRate / 2}%</span>
                            <b>{money(totals.cgst)}</b>
                          </div>
                          <div>
                            <span>SGST @ {doc.gstRate / 2}%</span>
                            <b>{money(totals.sgst)}</b>
                          </div>
                        </>
                      ) : (
                        <div>
                          <span>IGST @ {doc.gstRate}%</span>
                          <b>{money(totals.igst)}</b>
                        </div>
                      )}
                      <div className="grand">
                        <span>GRAND TOTAL</span>
                        <b>{money(totals.total)}</b>
                      </div>
                    </div>
                  </div>
                  <div className="paperterms">
                    <b>TERMS & CONDITIONS</b>
                    <ol>
                      {doc.terms.filter(Boolean).map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ol>
                    {doc.notes && <p>{doc.notes}</p>}
                  </div>
                  <div className="bank">
                    <div>
                      <b>ITW BANK DETAILS</b>
                      <span>Bank of Baroda</span>
                      <span>A/c No.: 02020200000456</span>
                      <span>IFSC: BARB0WAGBAR</span>
                      <span>Branch: Waghodia Road, Vadodara – 390017</span>
                      <span>PAN: ACHPT0416A | GSTIN: 24ACHPT0416A1Z7</span>
                    </div>

                    <div className="sign">
                      <b>FOR INDIAN TIN WORKS</b>

                      {doc.signatureDataUrl ? (
                        <img
                          className="signature-image"
                          src={doc.signatureDataUrl}
                          alt="Authorized signature"
                        />
                      ) : (
                        <div className="signspace" />
                      )}

                      <span>Authorized Signatory</span>
                    </div>
                  </div>
                  <footer className="paperfoot">
                    <b>INDIAN TIN WORKS</b>
                    <span>Industrial Kitchen Systems & Metal Works</span>
                    <span>Design • Manufacture • Supply • Installation</span>
                  </footer>
                </article>
                <div className="previewnote">
                  Preview uses A4 proportions. Select <b>Print / Save PDF</b>{" "}
                  for a clean, watermark-ready document.
                </div>
              </div>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
