(() => {
  const config = window.SIMPLY_BAKED_CONFIG;
  const products = window.SIMPLY_BAKED_PRODUCTS || [];
  const grid = document.getElementById("productGrid");
  const orderModalEl = document.getElementById("orderModal");
  const orderModal = new bootstrap.Modal(orderModalEl);
  const toast = new bootstrap.Toast(document.getElementById("siteToast"));
  const siteNav = document.getElementById("siteNav");
  const scrollProgress = document.getElementById("scrollProgress");
  const mainNavCollapse = document.getElementById("mainNav");
  const buyerQuantityInput = document.getElementById("buyerQuantity");
  const buyerPhoneInput = document.getElementById("buyerPhone");
  const quantityHint = document.getElementById("quantityHint");
  const phoneHint = document.getElementById("phoneHint");
  let activeProduct = null;

  const money = (value) =>
    `${config.currencySymbol}${Number(value).toLocaleString("en-IN")}`;

  const notify = (message) => {
    document.querySelector("#siteToast .toast-body").textContent = message;
    toast.show();
  };

  const openWhatsapp = (message) => {
    window.open(
      `https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener",
    );
  };

  function bindPhoneInput(input, hintEl) {
    if (!input) return;
    const syncPhone = () => {
      const digits = input.value.replace(/\D/g, "").slice(0, 10);
      if (input.value !== digits) {
        input.value = digits;
      }
      if (digits.length === 10) {
        input.setCustomValidity("");
      } else {
        input.setCustomValidity("Please enter a 10-digit mobile number.");
      }
      if (hintEl) {
        hintEl.classList.remove("is-valid", "is-invalid");
        if (digits.length === 10) {
          hintEl.textContent = "10 digits entered";
          hintEl.classList.add("is-valid");
        } else if (digits.length > 0) {
          hintEl.textContent = `${digits.length}/10 digits entered`;
          hintEl.classList.add("is-invalid");
        } else {
          hintEl.textContent = "Enter 10 digits";
        }
      }
    };
    input.addEventListener("input", syncPhone);
    syncPhone();
  }

  function renderProducts(category = "All") {
    const visible =
      category === "All"
        ? products
        : products.filter((product) => product.category === category);
    grid.innerHTML = visible
      .map(
        (product, index) => `
      <div class="col-sm-6 col-lg-4 product-col" style="--delay:${index * 70}ms">
        <article class="product-card">
          <div class="product-image-wrap">
            <img src="${product.image}" alt="${product.name}" loading="lazy">
            <span class="product-category">${product.category}</span>
            <button class="quick-order" type="button" data-order="${product.id}" aria-label="Order ${product.name}">＋</button>
          </div>
          <div class="product-info">
            <div>
              <h3>${product.name}</h3>
              <p>${product.description}</p>
            </div>
            <div class="product-bottom">
              <div>
                <strong>${money(product.price)}</strong>
                <small>${product.unit}</small>
              </div>
              <button type="button" class="btn btn-outline-dark rounded-pill px-3 buy-button" data-order="${product.id}">Buy now ↗</button>
            </div>
          </div>
        </article>
      </div>`,
      )
      .join("");
  }

  function openOrder(productId) {
    activeProduct = products.find((product) => product.id === productId);
    if (!activeProduct) return;
    document.getElementById("productOrderForm").reset();
    document.getElementById("selectedProductId").value = activeProduct.id;
    document.getElementById("modalProductName").textContent =
      activeProduct.name;
    document.getElementById("modalProductUnit").textContent =
      `${activeProduct.unit} · ${money(activeProduct.price)}`;
    document.getElementById("modalProductImage").src = activeProduct.image;
    document.getElementById("modalProductImage").alt = activeProduct.name;
    buyerQuantityInput.value = 1;
    quantityHint.textContent = "Up to 50 boxes per order";
    quantityHint.classList.remove("is-invalid");
    buyerPhoneInput.dispatchEvent(new Event("input"));
    updateTotal();
    orderModal.show();
  }

  function updateTotal() {
    const raw = buyerQuantityInput.value.replace(/\D/g, "");
    let qty = Number(raw);
    if (raw !== "" && qty > 50) {
      qty = 50;
      buyerQuantityInput.value = "50";
      quantityHint.textContent = "Maximum 50 per order";
      quantityHint.classList.add("is-invalid");
    } else {
      if (raw !== buyerQuantityInput.value) {
        buyerQuantityInput.value = raw;
      }
      quantityHint.textContent = "Up to 50 boxes per order";
      quantityHint.classList.remove("is-invalid");
    }
    const effectiveQty = Math.min(50, Math.max(1, qty || 1));
    document.getElementById("estimatedTotal").textContent = money(
      (activeProduct?.price || 0) * effectiveQty,
    );
  }

  buyerQuantityInput.addEventListener("input", updateTotal);

  buyerQuantityInput.addEventListener("blur", () => {
    const qty = Number(buyerQuantityInput.value);
    if (!qty || qty < 1) {
      buyerQuantityInput.value = "1";
    } else if (qty > 50) {
      buyerQuantityInput.value = "50";
    }
    updateTotal();
  });

  bindPhoneInput(buyerPhoneInput, phoneHint);
  bindPhoneInput(document.getElementById("cakePhone"));
  bindPhoneInput(document.getElementById("contactPhone"));

  grid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-order]");
    if (button) openOrder(button.dataset.order);
  });

  document
    .getElementById("categoryFilters")
    .addEventListener("click", (event) => {
      const button = event.target.closest("[data-category]");
      if (!button) return;
      document
        .querySelectorAll(".filter-pill")
        .forEach((item) => item.classList.toggle("active", item === button));
      renderProducts(button.dataset.category);
    });

  document
    .getElementById("productOrderForm")
    .addEventListener("submit", (event) => {
      event.preventDefault();
      if (!activeProduct) return;
      const phone = buyerPhoneInput.value.replace(/\D/g, "");
      if (phone.length !== 10) {
        phoneHint.textContent = "Please enter an exact 10-digit number";
        phoneHint.classList.add("is-invalid");
        buyerPhoneInput.focus();
        notify("Please enter a valid 10-digit mobile number.");
        return;
      }
      const name = document.getElementById("buyerName").value.trim();
      const quantity = Math.min(
        50,
        Math.max(1, Number(buyerQuantityInput.value) || 1),
      );
      const address = document.getElementById("buyerAddress").value.trim();
      const notes = document.getElementById("buyerNotes").value.trim();
      const total = activeProduct.price * quantity;
      const message = [
        "Hi Simply Baked! I'd like to place an order.",
        "",
        `Name: ${name}`,
        `Phone: ${phone}`,
        `Product: ${activeProduct.name}`,
        `Quantity: ${quantity} × ${money(activeProduct.price)} (${activeProduct.unit})`,
        `Estimated total: ${money(total)}`,
        `Delivery address: ${address}`,
        "Delivery: Same-day delivery requested (subject to availability)",
        `Extra instructions: ${notes || "None"}`,
        "",
        "I understand that pay on delivery is accepted for pre-made products. Please confirm availability and the final amount.",
      ].join("\n");
      openWhatsapp(message);
      orderModal.hide();
      notify("Opening WhatsApp with your order details.");
    });

  const designRadios = document.querySelectorAll(
    'input[name="cakeDesignChoice"]',
  );
  const referenceNote = document.getElementById("referenceNote");
  const referenceNoteText = document.getElementById("referenceNoteText");

  function getSelectedDesign() {
    const checked = document.querySelector(
      'input[name="cakeDesignChoice"]:checked',
    );
    return checked ? checked.value : "I'll share my own reference";
  }

  function updateReferenceNote() {
    const designValue = getSelectedDesign();
    const isOwnReference = designValue === "I'll share my own reference";
    referenceNote.classList.toggle("is-highlighted", isOwnReference);
    referenceNoteText.textContent = isOwnReference
      ? "Please upload your reference photo directly in the WhatsApp chat once your enquiry opens."
      : "Want to share an inspiration photo along with this style? You can upload it directly in the WhatsApp chat.";
  }

  designRadios.forEach((radio) =>
    radio.addEventListener("change", updateReferenceNote),
  );
  updateReferenceNote();

  document.getElementById("cakeForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const phoneInput = document.getElementById("cakePhone");
    const phone = phoneInput.value.replace(/\D/g, "");
    if (phone.length !== 10) {
      phoneInput.focus();
      notify("Please enter a valid 10-digit mobile number.");
      return;
    }
    const designValue = getSelectedDesign();
    const sharePhotoInChat = designValue === "I'll share my own reference";
    const fields = [
      ["Cake type", document.getElementById("cakeType").value],
      ["Weight", document.getElementById("cakeWeight").value],
      [
        "Flavour / filling",
        document.getElementById("cakeFlavour").value.trim() || "Not specified",
      ],
      [
        "Approx. servings",
        document.getElementById("cakeServings").value || "Not specified",
      ],
      ["Design", designValue],
      [
        "Reference photo",
        sharePhotoInChat
          ? "Will upload in WhatsApp chat"
          : "Optional (can share in WhatsApp chat)",
      ],
      [
        "Message on cake",
        document.getElementById("cakeMessage").value.trim() || "None",
      ],
      ["Delivery date", document.getElementById("cakeDate").value],
      ["Name", document.getElementById("cakeName").value.trim()],
      ["Phone", phone],
      [
        "Delivery area / address",
        document.getElementById("cakeAddress").value.trim(),
      ],
      [
        "Extra instructions",
        document.getElementById("cakeNotes").value.trim() || "None",
      ],
    ];
    const message = [
      "Hi Simply Baked! I'd like a custom cake quote.",
      "",
      ...fields.map(([label, value]) => `${label}: ${value}`),
      "",
      "Payment terms: 20% advance to confirm the custom cake order and the remaining 80% after delivery.",
      sharePhotoInChat
        ? "I will upload my reference photo in this chat right now. Please share the quote and confirm availability!"
        : "Please share the quote and confirm availability",
    ].join("\n");
    openWhatsapp(message);
    notify("Opening WhatsApp for your custom cake quote.");
  });

  document.getElementById("contactForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const phoneInput = document.getElementById("contactPhone");
    const phone = phoneInput.value.replace(/\D/g, "");
    if (phone.length !== 10) {
      phoneInput.focus();
      notify("Please enter a valid 10-digit mobile number.");
      return;
    }
    const name = document.getElementById("contactName").value.trim();
    const topic = document.getElementById("contactTopic").value;
    const note = document.getElementById("contactMessage").value.trim();
    const message = [
      "Hi Simply Baked! I'd like to get in touch.",
      "",
      `Name: ${name}`,
      `Phone: ${phone}`,
      `Enquiry about: ${topic}`,
      `Message: ${note}`,
    ].join("\n");
    openWhatsapp(message);
    event.currentTarget.reset();
    phoneInput.dispatchEvent(new Event("input"));
    notify("Opening WhatsApp chat.");
  });

  const dateInput = document.getElementById("cakeDate");
  const today = new Date();
  const localDate = new Date(
    today.getTime() - today.getTimezoneOffset() * 60000,
  )
    .toISOString()
    .slice(0, 10);
  dateInput.min = localDate;

  renderProducts();

  const navLinks = Array.from(document.querySelectorAll(".site-nav .nav-link"));
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (mainNavCollapse.classList.contains("show")) {
        bootstrap.Collapse.getOrCreateInstance(mainNavCollapse).hide();
      }
    });
  });

  function handleScroll() {
    const scrollTop = window.scrollY;
    const docHeight =
      document.documentElement.scrollHeight - window.innerHeight;
    const progress =
      docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
    scrollProgress.style.width = `${progress}%`;
    siteNav.classList.toggle("is-scrolled", scrollTop > 24);

    let currentId = "";
    sections.forEach((section) => {
      if (scrollTop + 140 >= section.offsetTop) {
        currentId = `#${section.id}`;
      }
    });
    navLinks.forEach((link) => {
      link.classList.toggle("active", link.getAttribute("href") === currentId);
    });
  }

  window.addEventListener("scroll", handleScroll, { passive: true });
  handleScroll();

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 },
  );

  document
    .querySelectorAll(".reveal-block")
    .forEach((element) => observer.observe(element));
})();
