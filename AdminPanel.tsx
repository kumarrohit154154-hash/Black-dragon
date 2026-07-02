import React, { useState, useEffect } from "react";
import { 
  db, 
  DeviceData, 
  BuyRequest, 
  handleFirestoreError, 
  OperationType 
} from "../firebase";
import { 
  collection, 
  onSnapshot, 
  doc, 
  updateDoc, 
  getDoc,
  setDoc,
  deleteDoc
} from "firebase/firestore";
import { 
  CheckCircle, 
  XCircle, 
  Edit2, 
  Users, 
  Coins, 
  Search, 
  Check, 
  X, 
  RefreshCw, 
  ShieldAlert, 
  Layers, 
  TrendingUp, 
  Hash, 
  Filter,
  Plus,
  Trash2
} from "lucide-react";

export default function AdminPanel() {
  const [devices, setDevices] = useState<DeviceData[]>([]);
  const [buyRequests, setBuyRequests] = useState<BuyRequest[]>([]);
  
  const [searchDeviceQuery, setSearchDeviceQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  
  // Direct edits state
  const [editingDeviceId, setEditingDeviceId] = useState<string | null>(null);
  const [editingBetsCount, setEditingBetsCount] = useState<number>(0);
  
  // Custom manual client registration state
  const [manualDeviceId, setManualDeviceId] = useState<string>("");
  const [manualBetsCount, setManualBetsCount] = useState<number>(10);
  const [manualError, setManualError] = useState<string>("");

  // Loading/Operation states
  const [processingId, setProcessingId] = useState<string | null>(null);

  // Load all registered Devices in real-time
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "devices"), (snap) => {
      const devList: DeviceData[] = [];
      snap.forEach((d) => {
        devList.push(d.data() as DeviceData);
      });
      // Sort newer updated ones first
      devList.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
      setDevices(devList);
    }, (error) => {
      console.error("Firestore loading error:", error);
    });
    return unsub;
  }, []);

  // Load all user pay orders in real-time
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "buyRequests"), (snap) => {
      const orderList: BuyRequest[] = [];
      snap.forEach((d) => {
        orderList.push(d.data() as BuyRequest);
      });
      // Sort pending first, then by date desc
      orderList.sort((a, b) => {
        if (a.status === "pending" && b.status !== "pending") return -1;
        if (a.status !== "pending" && b.status === "pending") return 1;
        return (b.createdAt || "").localeCompare(a.createdAt || "");
      });
      setBuyRequests(orderList);
    }, (error) => {
      console.error("Firestore buy requests load error:", error);
    });
    return unsub;
  }, []);

  // Update direct Device Token counts
  const handleSaveBetsCount = async (deviceId: string) => {
    const deviceRef = doc(db, "devices", deviceId);
    try {
      await updateDoc(deviceRef, {
        betsCount: editingBetsCount,
        updatedAt: new Date().toISOString()
      });
      setEditingDeviceId(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `devices/${deviceId}`);
    }
  };

  // Create a device manually
  const handleCreateManualDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    setManualError("");
    const cleanedId = manualDeviceId.trim().toUpperCase();
    if (!cleanedId || cleanedId.length < 4) {
      setManualError("Device ID must be at least 4 characters.");
      return;
    }

    try {
      const deviceRef = doc(db, "devices", cleanedId);
      const newDevice: DeviceData = {
        deviceId: cleanedId,
        betsCount: manualBetsCount,
        freeBetsClaimed: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      await setDoc(deviceRef, newDevice);
      setManualDeviceId("");
      setManualBetsCount(10);
    } catch (err) {
      setManualError("Failed to register custom device.");
      console.error(err);
    }
  };

  // Approve users payment buy requests
  const handleApproveRequest = async (request: BuyRequest) => {
    setProcessingId(request.id);
    const orderRef = doc(db, "buyRequests", request.id);
    const deviceRef = doc(db, "devices", request.deviceId);

    try {
      // 1. Fetch current device balance to accurately add bets
      const devSnap = await getDoc(deviceRef);
      let nextBetsCount = request.betsCount;

      if (devSnap.exists()) {
        const devData = devSnap.data() as DeviceData;
        nextBetsCount += devData.betsCount;
      }

      // 2. Write updating values atomically
      await updateDoc(orderRef, {
        status: "approved",
        updatedAt: new Date().toISOString()
      });

      // If device doesn't exist yet, we seed it with setDoc; else updateDoc
      await setDoc(deviceRef, {
        deviceId: request.deviceId,
        betsCount: nextBetsCount,
        freeBetsClaimed: true,
        updatedAt: new Date().toISOString()
      }, { merge: true });

    } catch (err) {
      console.error("Approve transaction failed:", err);
    } finally {
      setProcessingId(null);
    }
  };

  // Reject user order
  const handleRejectRequest = async (requestId: string) => {
    setProcessingId(requestId);
    const orderRef = doc(db, "buyRequests", requestId);
    try {
      await updateDoc(orderRef, {
        status: "rejected",
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      console.error("Reject transaction failed:", err);
    } finally {
      setProcessingId(null);
    }
  };

  // Delete transaction log
  const handleDeleteRequest = async (requestId: string) => {
    if (!window.confirm("Are you sure you want to delete this log? This action is irreversible.")) return;
    try {
      await deleteDoc(doc(db, "buyRequests", requestId));
    } catch (err) {
      console.error("Delete request error:", err);
    }
  };

  // Filter devices list based on search bar
  const filteredDevices = devices.filter(dev => 
    dev.deviceId.toLowerCase().includes(searchDeviceQuery.toLowerCase())
  );

  // Filter pending orders list based on selected status tab
  const filteredRequests = buyRequests.filter(req => 
    statusFilter === "all" ? true : req.status === statusFilter
  );

  return (
    <div className="text-gray-100 max-w-4xl mx-auto min-h-screen pb-16 px-4">
      {/* Title Header */}
      <div className="bg-gradient-to-tr from-stone-900 to-red-950/90 py-6 px-6 rounded-2xl border border-red-500/20 shadow-xl mt-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <ShieldAlert className="w-6 h-6 text-red-500 animate-pulse" />
            <h1 className="text-xl font-black tracking-tight text-white uppercase">
              DRAGON CONTROLLER PANEL
            </h1>
          </div>
          <p className="text-xs text-stone-300 mt-1">
            Configure system states, credit deposits, and review active client devices.
          </p>
        </div>

        <div className="flex gap-4">
          <div className="bg-stone-900/90 px-3 py-1.5 rounded-lg border border-white/5 text-center">
            <span className="text-[10px] text-stone-400 block uppercase font-bold">Devices</span>
            <span className="text-lg font-mono font-bold text-red-400">{devices.length}</span>
          </div>
          <div className="bg-stone-900/90 px-3 py-1.5 rounded-lg border border-white/5 text-center">
            <span className="text-[10px] text-stone-400 block uppercase font-bold">Pending</span>
            <span className="text-lg font-mono font-bold text-amber-400">
              {buyRequests.filter(r => r.status === "pending").length}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        
        {/* LEFT COLUMN: DEVICES CONTROL (5/12 width) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Quick Manual Device Credit Override Form */}
          <div className="bg-stone-950 p-5 rounded-2xl border border-stone-800 shadow-xl">
            <h3 className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center space-x-1.5 mb-3">
              <Plus className="w-4 h-4" />
              <span>Credit Manual Client</span>
            </h3>

            <form onSubmit={handleCreateManualDevice} className="space-y-3">
              <div>
                <label className="block text-[10px] text-stone-400 uppercase font-bold mb-1">
                  Device ID
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. WD-A3F12"
                  value={manualDeviceId}
                  onChange={(e) => setManualDeviceId(e.target.value)}
                  className="w-full bg-stone-900 text-xs text-white border border-stone-800 rounded-lg px-3 py-2 focus:outline-none focus:border-red-500 font-mono font-bold uppercase"
                />
              </div>

              <div>
                <label className="block text-[10px] text-stone-400 uppercase font-bold mb-1">
                  Bets Token Count
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  value={manualBetsCount}
                  onChange={(e) => setManualBetsCount(parseInt(e.target.value) || 0)}
                  className="w-full bg-stone-900 text-xs text-white border border-stone-800 rounded-lg px-3 py-2 focus:outline-none focus:border-red-500 font-bold"
                />
              </div>

              {manualError && <p className="text-red-500 text-[10px]">{manualError}</p>}

              <button
                type="submit"
                className="w-full py-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-bold text-xs uppercase rounded-lg active:scale-95 transition"
              >
                Register & Credit Device
              </button>
            </form>
          </div>

          {/* Device Search & Details */}
          <div className="bg-stone-950 p-5 rounded-2xl border border-stone-800 shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center space-x-1.5 text-xs font-bold text-white uppercase">
                <Users className="w-4 h-4 text-stone-400" />
                <span>Device Directory</span>
              </div>
            </div>

            {/* Directory search input */}
            <div className="relative mb-3">
              <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-stone-500" />
              <input
                type="text"
                value={searchDeviceQuery}
                onChange={(e) => setSearchDeviceQuery(e.target.value)}
                placeholder="Search by Device ID..."
                className="w-full bg-stone-900 border border-stone-800 text-[11px] text-white rounded-lg pl-8 pr-3 py-2 placeholder-stone-600 focus:outline-none focus:border-stone-500 font-mono"
              />
            </div>

            {/* Device list */}
            <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
              {filteredDevices.length === 0 ? (
                <div className="text-center p-6 text-stone-500 text-xs">
                  No corresponding devices found.
                </div>
              ) : (
                filteredDevices.map((dev) => (
                  <div 
                    key={dev.deviceId} 
                    className="bg-stone-900/60 p-3 rounded-xl border border-stone-850 flex justify-between items-center"
                  >
                    <div className="space-y-1">
                      <span className="text-xs font-mono font-bold text-white block">
                        {dev.deviceId}
                      </span>
                      <span className="text-[10px] text-stone-500 block">
                        Updated: {dev.updatedAt ? new Date(dev.updatedAt).toLocaleTimeString() : "Never"}
                      </span>
                    </div>

                    <div className="flex items-center space-x-2">
                      {editingDeviceId === dev.deviceId ? (
                        <div className="flex items-center space-x-1">
                          <input
                            type="number"
                            value={editingBetsCount}
                            onChange={(e) => setEditingBetsCount(Math.max(0, parseInt(e.target.value) || 0))}
                            className="bg-stone-950 text-white font-bold text-xs p-1 rounded border border-white/10 w-12 text-center"
                          />
                          <button 
                            onClick={() => handleSaveBetsCount(dev.deviceId)}
                            className="p-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded transition"
                            title="Save"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button 
                            onClick={() => setEditingDeviceId(null)}
                            className="p-1 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded transition"
                            title="Cancel"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center space-x-1 bg-stone-950 px-2 py-1 rounded border border-white/5 font-mono">
                            <Coins className="w-3 h-3 text-amber-400" />
                            <span className="text-xs font-bold text-amber-300">{dev.betsCount}</span>
                          </div>
                          <button 
                            onClick={() => {
                              setEditingDeviceId(dev.deviceId);
                              setEditingBetsCount(dev.betsCount);
                            }}
                            className="p-1 bg-stone-800 hover:bg-stone-700 text-stone-400 hover:text-white rounded transition"
                            title="Inject Bets token count"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: BUY REQUESTS (7/12 width) */}
        <div className="lg:col-span-7">
          
          <div className="bg-stone-950 p-5 rounded-2xl border border-stone-800 shadow-xl min-h-[480px]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-stone-900 gap-3">
              <div className="flex items-center space-x-2">
                <Layers className="w-5 h-5 text-amber-500 animate-pulse" />
                <div>
                  <h3 className="text-sm font-black uppercase text-white tracking-tight">
                    Verify deposits Buy Requests
                  </h3>
                  <span className="text-[10px] text-stone-400 block -mt-1 font-medium">Verify 12-digit UTR values with bank statements</span>
                </div>
              </div>

              {/* Status filter selection tabs */}
              <div className="flex bg-stone-900 p-1 rounded-lg border border-white/5 gap-1 self-start sm:self-auto">
                {(["all", "pending", "approved", "rejected"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setStatusFilter(tab)}
                    className={`px-2 py-1 text-[10px] font-black uppercase rounded transition ${
                      statusFilter === tab 
                        ? "bg-amber-500 text-stone-950 shadow-md font-extrabold" 
                        : "text-stone-400 hover:text-white"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {/* List of orders */}
            <div className="mt-4 space-y-3 max-h-[600px] overflow-y-auto pr-1">
              {filteredRequests.length === 0 ? (
                <div className="text-center p-12 text-stone-500 text-xs">
                  No buy requests match this filter.
                </div>
              ) : (
                filteredRequests.map((req) => (
                  <div 
                    key={req.id} 
                    className={`p-4 rounded-xl border transition-all ${
                      req.status === "pending"
                        ? "bg-gradient-to-r from-amber-500/5 to-amber-500/10 border-amber-500/30 shadow-inner"
                        : req.status === "approved"
                        ? "bg-emerald-950/20 border-emerald-500/10"
                        : "bg-rose-950/10 border-rose-500/10"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
                      <div>
                        {/* Device ID and Request ID */}
                        <div className="flex items-center space-x-2">
                          <span className="text-xs font-mono font-extrabold bg-stone-900 px-2 py-0.5 rounded border border-white/10 text-cyan-400">
                            {req.deviceId}
                          </span>
                          <span className="text-[10px] text-stone-500 font-mono">
                            Ref: {req.id}
                          </span>
                        </div>

                        {/* Order quantity & Price breakdown */}
                        <div className="mt-3 flex items-center space-x-4">
                          <div>
                            <span className="text-[9px] uppercase tracking-wider text-stone-400 font-bold block">Bets amount</span>
                            <span className="text-sm font-black text-amber-300">{req.betsCount} BETS</span>
                          </div>
                          <div>
                            <span className="text-[9px] uppercase tracking-wider text-stone-400 font-bold block">Rupees Payable</span>
                            <span className="text-sm font-black text-emerald-400">₹{req.totalPrice}</span>
                          </div>
                        </div>

                        {/* UTR BOX - 12 DIGITS */}
                        <div className="mt-3 bg-stone-950 p-2.5 rounded-lg border border-white/5">
                          <span className="text-[9px] uppercase text-stone-400 font-bold block">UTR Transaction ID</span>
                          <span className="text-sm font-mono font-black text-yellow-300 tracking-wider">
                            {req.utr}
                          </span>
                        </div>

                        {/* Created time */}
                        <div className="mt-2 text-[10px] text-stone-500">
                          Requested: {req.createdAt ? new Date(req.createdAt).toLocaleString() : "Unknown"}
                        </div>
                      </div>

                      {/* Controls and confirmation checks */}
                      <div className="self-end sm:self-start flex flex-row sm:flex-col items-end gap-2 mt-2 sm:mt-0">
                        {req.status === "pending" ? (
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleRejectRequest(req.id)}
                              disabled={processingId !== null}
                              className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition active:scale-95 flex items-center space-x-1 disabled:opacity-50"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                            <button
                              onClick={() => handleApproveRequest(req)}
                              disabled={processingId !== null}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition active:scale-95 flex items-center space-x-1 disabled:opacity-50"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                          </div>
                        ) : (
                          <div className="text-right space-y-1.5">
                            <div>
                              {req.status === "approved" ? (
                                <span className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/35 px-2.5 py-1 rounded text-[10px] uppercase font-bold inline-flex items-center space-x-1">
                                  <Check className="w-3 h-3" />
                                  <span>Approved</span>
                                </span>
                              ) : (
                                <span className="bg-rose-500/15 text-rose-400 border border-rose-500/35 px-2.5 py-1 rounded text-[10px] uppercase font-bold inline-flex items-center space-x-1">
                                  <X className="w-3 h-3" />
                                  <span>Rejected</span>
                                </span>
                              )}
                            </div>
                            <button 
                              onClick={() => handleDeleteRequest(req.id)}
                              className="text-[10px] text-stone-500 hover:text-rose-400 transition flex items-center space-x-0.5 justify-end"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete log</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
