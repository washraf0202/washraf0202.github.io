(function () {
  const msg = document.getElementById("msg");
  const loginSection = document.getElementById("login-section");
  const dashboardSection = document.getElementById("dashboard-section");
  const logoutLink = document.getElementById("logout-link");
  const modalRoot = document.getElementById("modal-root");

  let cars = [];

  function showMsg(text, kind) {
    msg.innerHTML = `<div class="msg ${kind}">${text}</div>`;
    setTimeout(() => (msg.innerHTML = ""), 6000);
  }
  function money(n) {
    return "£" + Number(n).toLocaleString();
  }
  function db() {
    return walverdenRequireDb();
  }

  // ---------- Auth ----------

  if (!window.walverdenDb) {
    loginSection.innerHTML = `<div class="msg error">Backend not configured yet. Set FIREBASE_CONFIG in assets/js/config.js.</div>`;
  } else {
    document.getElementById("login-form").onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await window.walverdenAuth.signInWithEmailAndPassword(fd.get("email"), fd.get("password"));
      } catch (error) {
        showMsg("Login failed: " + error.message, "error");
      }
    };
    logoutLink.onclick = async (e) => {
      e.preventDefault();
      await window.walverdenAuth.signOut();
      location.reload();
    };
    window.walverdenAuth.onAuthStateChanged((user) => {
      if (user) enterDashboard();
    });
  }

  function enterDashboard() {
    loginSection.classList.add("hidden");
    dashboardSection.classList.remove("hidden");
    logoutLink.classList.remove("hidden");
    loadAll();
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

  function carLabel(carId) {
    const c = cars.find((x) => x.id === carId);
    return c ? `${c.year || ""} ${c.make} ${c.model}`.trim() : "—";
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
        ${["available", "reserved", "sold"]
          .map((s) => `<option value="${s}" ${car?.status === s ? "selected" : ""}>${s}</option>`)
          .join("")}
      </select>`,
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
        };
        if (car) {
          await db().collection("cars").doc(car.id).update(payload);
        } else {
          payload.created_at = firebase.firestore.FieldValue.serverTimestamp();
          await db().collection("cars").add(payload);
        }
        showMsg("Car saved.", "ok");
        loadCars();
      }
    );
  }

  async function deleteCar(id) {
    if (!confirm("Delete this car permanently?")) return;
    try {
      await db().collection("cars").doc(id).delete();
      loadCars();
    } catch (err) {
      showMsg("Couldn't delete: " + err.message, "error");
    }
  }

  async function loadCars() {
    try {
      const snap = await db().collection("cars").orderBy("created_at", "desc").get();
      cars = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (err) {
      return showMsg("Couldn't load cars: " + err.message, "error");
    }
    document.getElementById("cars-table-body").innerHTML = cars
      .map(
        (c) => `
      <tr>
        <td>${c.year || ""} ${c.make} ${c.model}</td>
        <td>${money(c.price)}</td>
        <td>${c.mileage ? c.mileage.toLocaleString() : ""}</td>
        <td><span class="status ${c.status}">${c.status}</span></td>
        <td class="row-actions">
          <button class="secondary edit-car" data-id="${c.id}">Edit</button>
          <button class="danger delete-car" data-id="${c.id}">Delete</button>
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
    let data;
    try {
      const snap = await db().collection("enquiries").orderBy("created_at", "desc").get();
      data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (err) {
      return showMsg("Couldn't load enquiries: " + err.message, "error");
    }
    document.getElementById("enquiries-table-body").innerHTML = data
      .map(
        (e) => `
      <tr>
        <td>${e.created_at?.toDate ? e.created_at.toDate().toLocaleDateString() : ""}</td>
        <td>${e.kind === "buy_request" ? "Buy request" : "Enquiry"}</td>
        <td>${carLabel(e.car_id)}</td>
        <td>${e.name}<br><span style="color:var(--text-dim)">${e.email}${e.phone ? " · " + e.phone : ""}</span></td>
        <td>${e.message || ""}</td>
        <td>
          <select class="enquiry-status" data-id="${e.id}">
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
        try {
          await db().collection("enquiries").doc(sel.dataset.id).update({ status: sel.value });
        } catch (err) {
          showMsg("Couldn't update: " + err.message, "error");
        }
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
        await db().collection("sales").add({
          car_id: fd.get("car_id") || null,
          customer_name: fd.get("customer_name"),
          sale_price: Number(fd.get("sale_price")),
          sale_date: fd.get("sale_date"),
          notes: fd.get("notes") || null,
          created_at: firebase.firestore.FieldValue.serverTimestamp(),
        });
        showMsg("Sale logged.", "ok");
        loadSales();
      }
    );
  };

  async function loadSales() {
    let data;
    try {
      const snap = await db().collection("sales").orderBy("sale_date", "desc").get();
      data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (err) {
      return showMsg("Couldn't load sales: " + err.message, "error");
    }
    document.getElementById("sales-table-body").innerHTML = data
      .map(
        (s) => `
      <tr>
        <td>${s.sale_date}</td>
        <td>${carLabel(s.car_id)}</td>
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
        await db().collection("tasks").add({
          title: fd.get("title"),
          due_date: fd.get("due_date") || null,
          notes: fd.get("notes") || null,
          done: false,
          created_at: firebase.firestore.FieldValue.serverTimestamp(),
        });
        loadTasks();
      }
    );
  };

  async function toggleTask(id, done) {
    try {
      await db().collection("tasks").doc(id).update({ done });
    } catch (err) {
      showMsg("Couldn't update: " + err.message, "error");
    }
    loadTasks();
  }

  async function deleteTask(id) {
    try {
      await db().collection("tasks").doc(id).delete();
    } catch (err) {
      showMsg("Couldn't delete: " + err.message, "error");
    }
    loadTasks();
  }

  async function loadTasks() {
    let data;
    try {
      const snap = await db().collection("tasks").orderBy("due_date", "asc").get();
      data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (err) {
      return showMsg("Couldn't load tasks: " + err.message, "error");
    }
    document.getElementById("tasks-table-body").innerHTML = data
      .map(
        (t) => `
      <tr>
        <td><input type="checkbox" class="task-done" data-id="${t.id}" ${t.done ? "checked" : ""}></td>
        <td style="${t.done ? "text-decoration:line-through;color:var(--text-dim);" : ""}">${t.title}${t.notes ? `<br><span style="color:var(--text-dim)">${t.notes}</span>` : ""}</td>
        <td>${t.due_date || ""}</td>
        <td class="row-actions"><button class="danger delete-task" data-id="${t.id}">Delete</button></td>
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
        await db().collection("expenses").add({
          description: fd.get("description"),
          amount: Number(fd.get("amount")),
          category: fd.get("category") || null,
          expense_date: fd.get("expense_date"),
          created_at: firebase.firestore.FieldValue.serverTimestamp(),
        });
        loadExpenses();
      }
    );
  };

  async function deleteExpense(id) {
    try {
      await db().collection("expenses").doc(id).delete();
    } catch (err) {
      showMsg("Couldn't delete: " + err.message, "error");
    }
    loadExpenses();
  }

  async function loadExpenses() {
    let data;
    try {
      const snap = await db().collection("expenses").orderBy("expense_date", "desc").get();
      data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (err) {
      return showMsg("Couldn't load expenses: " + err.message, "error");
    }
    document.getElementById("expenses-table-body").innerHTML = data
      .map(
        (ex) => `
      <tr>
        <td>${ex.expense_date}</td>
        <td>${ex.description}</td>
        <td>${ex.category || ""}</td>
        <td>${money(ex.amount)}</td>
        <td class="row-actions"><button class="danger delete-expense" data-id="${ex.id}">Delete</button></td>
      </tr>`
      )
      .join("");
    document.querySelectorAll(".delete-expense").forEach((b) =>
      b.addEventListener("click", () => deleteExpense(b.dataset.id))
    );
    renderStats(null, null, data);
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
    const newEnquiries = (lastEnquiries || []).filter((e) => e.status === "new").length;
    const thisMonth = new Date().toISOString().slice(0, 7);
    const salesThisMonth = (lastSales || []).filter((s) => s.sale_date?.startsWith(thisMonth));
    const expensesThisMonth = (lastExpenses || []).filter((e) => e.expense_date?.startsWith(thisMonth));
    const salesTotal = salesThisMonth.reduce((sum, s) => sum + Number(s.sale_price), 0);
    const expensesTotal = expensesThisMonth.reduce((sum, e) => sum + Number(e.amount), 0);

    document.getElementById("stats").innerHTML = `
      <div class="stat-card"><div class="num">${available}</div><div class="label">Cars available</div></div>
      <div class="stat-card"><div class="num">${newEnquiries}</div><div class="label">New enquiries</div></div>
      <div class="stat-card"><div class="num">${money(salesTotal)}</div><div class="label">Sales this month</div></div>
      <div class="stat-card"><div class="num">${money(expensesTotal)}</div><div class="label">Expenses this month</div></div>`;
  }

  // ---------- Load everything ----------

  function loadAll() {
    loadCars().then(loadEnquiries);
    loadSales();
    loadTasks();
    loadExpenses();
  }
})();
