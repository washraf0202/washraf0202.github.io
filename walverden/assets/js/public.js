(function () {
  const grid = document.getElementById("grid");
  const count = document.getElementById("count");
  const msg = document.getElementById("msg");
  const modalRoot = document.getElementById("modal-root");

  function showMsg(text, kind) {
    msg.innerHTML = `<div class="msg ${kind}">${text}</div>`;
    setTimeout(() => (msg.innerHTML = ""), 6000);
  }

  function money(n) {
    return "£" + Number(n).toLocaleString();
  }

  function carCard(car) {
    const img = car.image_url || "";
    return `
      <div class="card car-card" data-id="${car.id}">
        ${img ? `<img src="${img}" alt="${car.make} ${car.model}">` : `<img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='260' height='160'%3E%3Crect width='100%25' height='100%25' fill='%23161920'/%3E%3C/svg%3E" alt="">`}
        <span class="status ${car.status}">${car.status}</span>
        <h3>${car.year ? car.year + " " : ""}${car.make} ${car.model}</h3>
        <div class="meta">${car.mileage ? car.mileage.toLocaleString() + " miles" : ""}</div>
        <div class="price">${money(car.price)}</div>
        <button class="enquire-btn" data-id="${car.id}" ${car.status !== "available" ? "disabled" : ""}>
          ${car.status === "available" ? "Enquire / Buy" : "Not available"}
        </button>
      </div>`;
  }

  function openModal(car) {
    modalRoot.innerHTML = `
      <div class="modal-backdrop" id="backdrop">
        <div class="modal">
          <span class="close" id="close-modal">&times;</span>
          <h2>${car.year ? car.year + " " : ""}${car.make} ${car.model}</h2>
          <p style="color:var(--text-dim)">${car.description || ""}</p>
          <form id="enquiry-form">
            <label>Your name</label>
            <input name="name" required>
            <label>Email</label>
            <input name="email" type="email" required>
            <label>Phone (optional)</label>
            <input name="phone">
            <label>Message</label>
            <textarea name="message" rows="3" placeholder="I'd like to arrange a viewing / I'd like to buy this car..."></textarea>
            <label>What would you like to do?</label>
            <select name="kind">
              <option value="enquiry">Ask a question</option>
              <option value="buy_request">Request to buy</option>
            </select>
            <button type="submit">Send</button>
          </form>
        </div>
      </div>`;
    document.getElementById("close-modal").onclick = () => (modalRoot.innerHTML = "");
    document.getElementById("backdrop").onclick = (e) => {
      if (e.target.id === "backdrop") modalRoot.innerHTML = "";
    };
    document.getElementById("enquiry-form").onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        const client = walverdenRequireClient();
        const { error } = await client.from("enquiries").insert({
          car_id: car.id,
          kind: fd.get("kind"),
          name: fd.get("name"),
          email: fd.get("email"),
          phone: fd.get("phone"),
          message: fd.get("message"),
        });
        if (error) throw error;
        modalRoot.innerHTML = "";
        showMsg("Thanks — we've received your message and will be in touch shortly.", "ok");
      } catch (err) {
        showMsg("Sorry, we couldn't send that: " + err.message, "error");
      }
    };
  }

  async function loadInventory() {
    try {
      const client = walverdenRequireClient();
      const { data, error } = await client
        .from("cars")
        .select("*")
        .neq("status", "in_prep")
        .order("created_at", { ascending: false });
      if (error) throw error;
      if (!data.length) {
        grid.innerHTML = `<p style="color:var(--text-dim)">No cars listed right now — check back soon.</p>`;
        count.textContent = "";
        return;
      }
      grid.innerHTML = data.map(carCard).join("");
      count.textContent = data.length + " car" + (data.length === 1 ? "" : "s");
      grid.querySelectorAll(".enquire-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const car = data.find((c) => c.id === btn.dataset.id);
          if (car) openModal(car);
        });
      });
    } catch (err) {
      grid.innerHTML = `<p style="color:var(--text-dim)">Inventory isn't available right now.</p>`;
      if (window.walverdenClient === null) {
        showMsg(
          "This site's backend hasn't been set up yet (see walverden/assets/js/config.js).",
          "error"
        );
      } else {
        showMsg("Couldn't load inventory: " + err.message, "error");
      }
    }
  }

  loadInventory();
})();
