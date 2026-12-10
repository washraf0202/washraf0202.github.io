(function () {
  const msg = document.getElementById("msg");
  const loginSection = document.getElementById("login-section");
  const dashboardSection = document.getElementById("dashboard-section");
  const logoutLink = document.getElementById("logout-link");
  const modalRoot = document.getElementById("modal-root");

  let cars = [];
  let demoMode = false;

  function showMsg(text, kind) {
    msg.innerHTML = `<div class="msg ${kind}">${text}</div>`;
    setTimeout(() => (msg.innerHTML = ""), 6000);
  }
  function money(n) {
    return "£" + Number(n).toLocaleString();
  }
  function client() {
    return walverdenRequireClient();
  }

  // ---------- Auth ----------

  if (!window.walverdenClient) {
    loginSection.innerHTML = `<div class="msg error">Backend not configured yet. Set SUPABASE_URL / SUPABASE_ANON_KEY in assets/js/config.js.</div>`;
  } else {
    document.getElementById("login-form").onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const { error } = await client().auth.signInWithPassword({
        email: fd.get("email"),
        password: fd.get("password"),
      });
      if (error) {
        showMsg("Login failed: " + error.message, "error");
      } else {
        enterDashboard();
      }
    };
    logoutLink.onclick = async (e) => {
      e.preventDefault();
      if (!demoMode) await client().auth.signOut();
      location.reload();
    };
    document.getElementById("view-demo-link").onclick = (e) => {
      e.preventDefault();
      demoMode = true;
      enterDashboard();
    };
    document.getElementById("exit-demo-link").onclick = (e) => {
      e.preventDefault();
      location.reload();
    };
    client()
      .auth.getSession()
      .then(({ data }) => {
        if (data.session) enterDashboard();
      });
  }

  function enterDashboard() {
    loginSection.classList.add("hidden");
    dashboardSection.classList.remove("hidden");
    logoutLink.classList.remove("hidden");
    if (demoMode) {
      document.getElementById("demo-banner").classList.remove("hidden");
      ["add-car-btn", "add-sale-btn", "add-task-btn", "add-expense-btn", "add-recovery-btn"].forEach((id) => {
        document.getElementById(id).classList.add("hidden");
      });
    }
    loadAll();
  }

  function demoBlocked() {
    if (demoMode) {
      showMsg("This is a read-only demo — log in as staff to make changes.", "error");
      return true;
    }
    return false;
  }

  // ---------- Tabs ----------

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.add("hidden"));
      btn.classList.add("active");
      document.getElementById("tab-" + btn.dataset.tab).classList.remove("hidden");
    });
  });

  // ---------- Generic modal form helper ----------

  function openFormModal(title, fieldsHtml, onSubmit) {
    modalRoot.innerHTML = `
      <div class="modal-backdrop" id="backdrop">
        <div class="modal">
          <span class="close" id="close-modal">&times;</span>
          <h2>${title}</h2>
          <form id="generic-form">${fieldsHtml}<button type="submit">Save</button></form>
        </div>
      </div>`;
    document.getElementById("close-modal").onclick = () => (modalRoot.innerHTML = "");
    document.getElementById("backdrop").onclick = (e) => {
      if (e.target.id === "backdrop") modalRoot.innerHTML = "";
    };
    document.getElementById("generic-form").onsubmit = async (e) => {
      e.preventDefault();
      try {
        await onSubmit(new FormData(e.target));
        modalRoot.innerHTML = "";
      } catch (err) {
        showMsg("Couldn't save: " + err.message, "error");
      }
    };
  }

  function carOptionsHtml(selectedId) {
    return cars
      .map(
        (c) =>
          `<option value="${c.id}" ${c.id === selectedId ? "selected" : ""}>${c.year || ""} ${c.make} ${c.model}</option>`
      )
      .join("");
  }

  // ---------- Inventory ----------

  document.getElementById("add-car-btn").onclick = () => openCarModal();

  function openCarModal(car) {
    openFormModal(
      car ? "Edit car" : "Add car",
      `
      <label>Make</label><input name="make" value="${car?.make || ""}" required>
      <label>Model</label><input name="model" value="${car?.model || ""}" required>
      <label>Year</label><input name="year" type="number" value="${car?.year || ""}">
      <label>Price (£)</label><input name="price" type="number" step="0.01" value="${car?.price || ""}" required>
      <label>Mileage</label><input name="mileage" type="number" value="${car?.mileage || ""}">
      <label>Image URL</label><input name="image_url" value="${car?.image_url || ""}">
      <label>Description</label><textarea name="description" rows="3">${car?.description || ""}</textarea>
      <label>Status</label>
      <select name="status">
        ${["in_prep", "available", "reserved", "sold"]
          .map((s) => `<option value="${s}" ${car?.status === s ? "selected" : ""}>${s.replace("_", " ")}</option>`)
          .join("")}
      </select>
      <label>Source</label>
      <input name="source" value="${car?.source || ""}" placeholder="e.g. auction, trade-in, part-exchange">
      <label>Cost price (£)</label><input name="cost_price" type="number" step="0.01" value="${car?.cost_price || ""}">
      <label>Intake date</label><input name="intake_date" type="date" value="${car?.intake_date || new Date().toISOString().slice(0, 10)}">`,
      async (fd) => {
        const payload = {
          make: fd.get("make"),
          model: fd.get("model"),
          year: fd.get("year") ? Number(fd.get("year")) : null,
          price: Number(fd.get("price")),
          mileage: fd.get("mileage") ? Number(fd.get("mileage")) : null,
          image_url: fd.get("image_url") || null,
          description: fd.get("description") || null,
          status: fd.get("status"),
          source: fd.get("source") || null,
          cost_price: fd.get("cost_price") ? Number(fd.get("cost_price")) : null,
          intake_date: fd.get("intake_date") || null,
        };
        const { error } = car
          ? await client().from("cars").update(payload).eq("id", car.id)
          : await client().from("cars").insert(payload);
        if (error) throw error;
        showMsg("Car saved.", "ok");
        loadCars();
      }
    );
  }

  async function deleteCar(id) {
    if (demoBlocked()) return;
    if (!confirm("Delete this car permanently?")) return;
    const { error } = await client().from("cars").delete().eq("id", id);
    if (error) return showMsg("Couldn't delete: " + error.message, "error");
    loadCars();
  }

  async function loadCars() {
    const { data, error } = await client().from("cars").select("*").order("created_at", { ascending: false });
    if (error) return showMsg("Couldn't load cars: " + error.message, "error");
    cars = data;
    document.getElementById("cars-table-body").innerHTML = data
      .map(
        (c) => `
      <tr>
        <td>${c.year || ""} ${c.make} ${c.model}</td>
        <td>${money(c.price)}</td>
        <td>${c.mileage ? c.mileage.toLocaleString() : ""}</td>
        <td><span class="status ${c.status}">${c.status.replace("_", " ")}</span></td>
        <td>${c.source || ""}</td>
        <td>${c.cost_price ? money(c.cost_price) : ""}</td>
        <td>${c.intake_date || ""}</td>
        <td class="row-actions">
          ${demoMode ? "" : `<button class="secondary edit-car" data-id="${c.id}">Edit</button>
          <button class="danger delete-car" data-id="${c.id}">Delete</button>`}
        </td>
      </tr>`
      )
      .join("");
    document.querySelectorAll(".edit-car").forEach((b) =>
      b.addEventListener("click", () => openCarModal(cars.find((c) => c.id === b.dataset.id)))
    );
    document.querySelectorAll(".delete-car").forEach((b) =>
      b.addEventListener("click", () => deleteCar(b.dataset.id))
    );
    renderStats();
  }

  // ---------- Enquiries ----------

  async function loadEnquiries() {
    const { data, error } = await client()
      .from("enquiries")
      .select("*, cars(make, model)")
      .order("created_at", { ascending: false });
    if (error) return showMsg("Couldn't load enquiries: " + error.message, "error");
    document.getElementById("enquiries-table-body").innerHTML = data
      .map(
        (e) => `
      <tr>
        <td>${new Date(e.created_at).toLocaleDateString()}</td>
        <td>${e.kind === "buy_request" ? "Buy request" : "Enquiry"}</td>
        <td>${e.cars ? e.cars.make + " " + e.cars.model : "—"}</td>
        <td>${e.name}<br><span style="color:var(--text-dim)">${e.email}${e.phone ? " · " + e.phone : ""}</span></td>
        <td>${e.message || ""}</td>
        <td>
          <select class="enquiry-status" data-id="${e.id}" ${demoMode ? "disabled" : ""}>
            ${["new", "contacted", "closed"]
              .map((s) => `<option value="${s}" ${e.status === s ? "selected" : ""}>${s}</option>`)
              .join("")}
          </select>
        </td>
        <td></td>
      </tr>`
      )
      .join("");
    document.querySelectorAll(".enquiry-status").forEach((sel) =>
      sel.addEventListener("change", async () => {
        if (demoBlocked()) return;
        const { error } = await client().from("enquiries").update({ status: sel.value }).eq("id", sel.dataset.id);
        if (error) showMsg("Couldn't update: " + error.message, "error");
      })
    );
    renderStats(data);
  }

  // ---------- Sales ----------

  document.getElementById("add-sale-btn").onclick = () => {
    openFormModal(
      "Log sale",
      `
      <label>Car</label><select name="car_id">${carOptionsHtml()}</select>
      <label>Customer name</label><input name="customer_name" required>
      <label>Sale price (£)</label><input name="sale_price" type="number" step="0.01" required>
      <label>Date</label><input name="sale_date" type="date" value="${new Date().toISOString().slice(0, 10)}">
      <label>Notes</label><textarea name="notes" rows="2"></textarea>`,
      async (fd) => {
        const { error } = await client().from("sales").insert({
          car_id: fd.get("car_id") || null,
          customer_name: fd.get("customer_name"),
          sale_price: Number(fd.get("sale_price")),
          sale_date: fd.get("sale_date"),
          notes: fd.get("notes") || null,
        });
        if (error) throw error;
        showMsg("Sale logged.", "ok");
        loadSales();
      }
    );
  };

  async function loadSales() {
    const { data, error } = await client()
      .from("sales")
      .select("*, cars(make, model)")
      .order("sale_date", { ascending: false });
    if (error) return showMsg("Couldn't load sales: " + error.message, "error");
    document.getElementById("sales-table-body").innerHTML = data
      .map(
        (s) => `
      <tr>
        <td>${s.sale_date}</td>
        <td>${s.cars ? s.cars.make + " " + s.cars.model : "—"}</td>
        <td>${s.customer_name}</td>
        <td>${money(s.sale_price)}</td>
        <td>${s.notes || ""}</td>
      </tr>`
      )
      .join("");
    renderStats(null, data);
  }

  // ---------- Tasks ----------

  document.getElementById("add-task-btn").onclick = () => {
    openFormModal(
      "Add task",
      `
      <label>Title</label><input name="title" required>
      <label>Due date</label><input name="due_date" type="date">
      <label>Notes</label><textarea name="notes" rows="2"></textarea>`,
      async (fd) => {
        const { error } = await client().from("tasks").insert({
          title: fd.get("title"),
          due_date: fd.get("due_date") || null,
          notes: fd.get("notes") || null,
        });
        if (error) throw error;
        loadTasks();
      }
    );
  };

  async function toggleTask(id, done) {
    if (demoBlocked()) return loadTasks();
    const { error } = await client().from("tasks").update({ done }).eq("id", id);
    if (error) showMsg("Couldn't update: " + error.message, "error");
    loadTasks();
  }

  async function deleteTask(id) {
    if (demoBlocked()) return;
    const { error } = await client().from("tasks").delete().eq("id", id);
    if (error) showMsg("Couldn't delete: " + error.message, "error");
    loadTasks();
  }

  async function loadTasks() {
    const { data, error } = await client().from("tasks").select("*").order("due_date", { ascending: true });
    if (error) return showMsg("Couldn't load tasks: " + error.message, "error");
    document.getElementById("tasks-table-body").innerHTML = data
      .map(
        (t) => `
      <tr>
        <td><input type="checkbox" class="task-done" data-id="${t.id}" ${t.done ? "checked" : ""} ${demoMode ? "disabled" : ""}></td>
        <td style="${t.done ? "text-decoration:line-through;color:var(--text-dim);" : ""}">${t.title}${t.notes ? `<br><span style="color:var(--text-dim)">${t.notes}</span>` : ""}</td>
        <td>${t.due_date || ""}</td>
        <td class="row-actions">${demoMode ? "" : `<button class="danger delete-task" data-id="${t.id}">Delete</button>`}</td>
      </tr>`
      )
      .join("");
    document.querySelectorAll(".task-done").forEach((cb) =>
      cb.addEventListener("change", () => toggleTask(cb.dataset.id, cb.checked))
    );
    document.querySelectorAll(".delete-task").forEach((b) =>
      b.addEventListener("click", () => deleteTask(b.dataset.id))
    );
  }

  // ---------- Expenses ----------

  document.getElementById("add-expense-btn").onclick = () => {
    openFormModal(
      "Add expense",
      `
      <label>Description</label><input name="description" required>
      <label>Amount (£)</label><input name="amount" type="number" step="0.01" required>
      <label>Category</label><input name="category" placeholder="e.g. parts, fuel, marketing">
      <label>Date</label><input name="expense_date" type="date" value="${new Date().toISOString().slice(0, 10)}">`,
      async (fd) => {
        const { error } = await client().from("expenses").insert({
          description: fd.get("description"),
          amount: Number(fd.get("amount")),
          category: fd.get("category") || null,
          expense_date: fd.get("expense_date"),
        });
        if (error) throw error;
        loadExpenses();
      }
    );
  };

  async function deleteExpense(id) {
    if (demoBlocked()) return;
    const { error } = await client().from("expenses").delete().eq("id", id);
    if (error) showMsg("Couldn't delete: " + error.message, "error");
    loadExpenses();
  }

  async function loadExpenses() {
    const { data, error } = await client()
      .from("expenses")
      .select("*")
      .order("expense_date", { ascending: false });
    if (error) return showMsg("Couldn't load expenses: " + error.message, "error");
    document.getElementById("expenses-table-body").innerHTML = data
      .map(
        (ex) => `
      <tr>
        <td>${ex.expense_date}</td>
        <td>${ex.description}</td>
        <td>${ex.category || ""}</td>
        <td>${money(ex.amount)}</td>
        <td class="row-actions">${demoMode ? "" : `<button class="danger delete-expense" data-id="${ex.id}">Delete</button>`}</td>
      </tr>`
      )
      .join("");
    document.querySelectorAll(".delete-expense").forEach((b) =>
      b.addEventListener("click", () => deleteExpense(b.dataset.id))
    );
    renderStats(null, null, data);
  }

  // ---------- Recoveries ----------

  document.getElementById("add-recovery-btn").onclick = () => {
    openFormModal(
      "Log recovery job",
      `
      <label>Customer name</label><input name="customer_name" required>
      <label>Phone</label><input name="phone">
      <label>Vehicle</label><input name="vehicle_description" placeholder="e.g. 2018 Ford Fiesta, reg or description">
      <label>Pickup location</label><input name="pickup_location">
      <label>Drop-off location</label><input name="dropoff_location" value="Walverden Autos workshop">
      <label>Job date</label><input name="job_date" type="date" value="${new Date().toISOString().slice(0, 10)}">
      <label>Cost (£)</label><input name="cost" type="number" step="0.01">
      <label>Status</label>
      <select name="status">
        ${["requested", "en_route", "completed", "invoiced"]
          .map((s) => `<option value="${s}">${s.replace("_", " ")}</option>`)
          .join("")}
      </select>
      <label>Notes</label><textarea name="notes" rows="2"></textarea>`,
      async (fd) => {
        const { error } = await client().from("recoveries").insert({
          customer_name: fd.get("customer_name"),
          phone: fd.get("phone") || null,
          vehicle_description: fd.get("vehicle_description") || null,
          pickup_location: fd.get("pickup_location") || null,
          dropoff_location: fd.get("dropoff_location") || null,
          job_date: fd.get("job_date"),
          cost: fd.get("cost") ? Number(fd.get("cost")) : null,
          status: fd.get("status"),
          notes: fd.get("notes") || null,
        });
        if (error) throw error;
        loadRecoveries();
      }
    );
  };

  async function deleteRecovery(id) {
    if (demoBlocked()) return;
    const { error } = await client().from("recoveries").delete().eq("id", id);
    if (error) showMsg("Couldn't delete: " + error.message, "error");
    loadRecoveries();
  }

  let lastRecoveries = null;

  async function loadRecoveries() {
    const { data, error } = await client()
      .from("recoveries")
      .select("*")
      .order("job_date", { ascending: false });
    if (error) return showMsg("Couldn't load recoveries: " + error.message, "error");
    lastRecoveries = data;
    document.getElementById("recoveries-table-body").innerHTML = data
      .map(
        (r) => `
      <tr>
        <td>${r.job_date}</td>
        <td>${r.customer_name}${r.phone ? `<br><span style="color:var(--text-dim)">${r.phone}</span>` : ""}</td>
        <td>${r.vehicle_description || ""}</td>
        <td>${r.pickup_location || "—"} &rarr; ${r.dropoff_location || "—"}</td>
        <td>${r.cost != null ? money(r.cost) : ""}</td>
        <td>
          <select class="recovery-status" data-id="${r.id}" ${demoMode ? "disabled" : ""}>
            ${["requested", "en_route", "completed", "invoiced"]
              .map((s) => `<option value="${s}" ${r.status === s ? "selected" : ""}>${s.replace("_", " ")}</option>`)
              .join("")}
          </select>
        </td>
        <td class="row-actions">${demoMode ? "" : `<button class="danger delete-recovery" data-id="${r.id}">Delete</button>`}</td>
      </tr>`
      )
      .join("");
    document.querySelectorAll(".recovery-status").forEach((sel) =>
      sel.addEventListener("change", async () => {
        if (demoBlocked()) return loadRecoveries();
        const { error } = await client().from("recoveries").update({ status: sel.value }).eq("id", sel.dataset.id);
        if (error) showMsg("Couldn't update: " + error.message, "error");
      })
    );
    document.querySelectorAll(".delete-recovery").forEach((b) =>
      b.addEventListener("click", () => deleteRecovery(b.dataset.id))
    );
    renderStats();
  }

  // ---------- Stats ----------

  let lastEnquiries = null,
    lastSales = null,
    lastExpenses = null;

  function renderStats(enquiries, sales, expenses) {
    if (enquiries) lastEnquiries = enquiries;
    if (sales) lastSales = sales;
    if (expenses) lastExpenses = expenses;
    const available = cars.filter((c) => c.status === "available").length;
    const inPrep = cars.filter((c) => c.status === "in_prep").length;
    const newEnquiries = (lastEnquiries || []).filter((e) => e.status === "new").length;
    const openRecoveries = (lastRecoveries || []).filter(
      (r) => r.status === "requested" || r.status === "en_route"
    ).length;
    const thisMonth = new Date().toISOString().slice(0, 7);
    const salesThisMonth = (lastSales || []).filter((s) => s.sale_date?.startsWith(thisMonth));
    const expensesThisMonth = (lastExpenses || []).filter((e) => e.expense_date?.startsWith(thisMonth));
    const salesTotal = salesThisMonth.reduce((sum, s) => sum + Number(s.sale_price), 0);
    const expensesTotal = expensesThisMonth.reduce((sum, e) => sum + Number(e.amount), 0);

    document.getElementById("stats").innerHTML = `
      <div class="stat-card"><div class="num">${available}</div><div class="label">Cars available</div></div>
      <div class="stat-card"><div class="num">${inPrep}</div><div class="label">Cars in prep</div></div>
      <div class="stat-card"><div class="num">${newEnquiries}</div><div class="label">New enquiries</div></div>
      <div class="stat-card"><div class="num">${openRecoveries}</div><div class="label">Open recovery jobs</div></div>
      <div class="stat-card"><div class="num">${money(salesTotal)}</div><div class="label">Sales this month</div></div>
      <div class="stat-card"><div class="num">${money(expensesTotal)}</div><div class="label">Expenses this month</div></div>`;
  }

  // ---------- Load everything ----------

  function loadAll() {
    loadCars().then(loadEnquiries);
    loadSales();
    loadTasks();
    loadExpenses();
    loadRecoveries();
  }
})();
