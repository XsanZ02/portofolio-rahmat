(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;

  var img = document.getElementById('portraitImg');
  var fallback = 'assets/images/profile-placeholder.svg';

  if (img) {
    img.addEventListener('error', function () {
      if (img.dataset.fb) return;
      img.dataset.fb = '1';
      img.src = fallback;
    });
  }

  document.querySelectorAll('img[loading="lazy"]').forEach(function (image) {
    function showImage() {
      image.classList.remove('is-loading');
      image.classList.add('is-loaded');
    }

    if (image.complete) {
      showImage();
      return;
    }

    image.classList.add('is-loading');
    image.addEventListener('load', showImage, { once: true });
    image.addEventListener('error', showImage, { once: true });
  });

  var wrap = document.getElementById('portrait');
  var fine = window.matchMedia('(pointer: fine)').matches;

  if (!reduce && fine && wrap) {
    var tx = 0;
    var ty = 0;
    var cx = 0;
    var cy = 0;
    var raf = null;

    function tick() {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      wrap.style.setProperty('--portrait-offset-x', cx.toFixed(2) + 'px');
      wrap.style.setProperty('--portrait-offset-y', cy.toFixed(2) + 'px');
      raf = (Math.abs(tx - cx) > 0.02 || Math.abs(ty - cy) > 0.02) ? requestAnimationFrame(tick) : null;
    }

    function go() {
      if (raf === null) raf = requestAnimationFrame(tick);
    }

    window.addEventListener('mousemove', function (e) {
      tx = (e.clientX / window.innerWidth - 0.5) * 14;
      ty = (e.clientY / window.innerHeight - 0.5) * 10;
      go();
    }, { passive: true });

    document.addEventListener('mouseleave', function () {
      tx = 0;
      ty = 0;
      go();
    });
  }

  var themeBtn = document.getElementById('themeToggle');
  if (themeBtn) {
    function applyTheme(dark) {
      root.setAttribute('data-theme', dark ? 'dark' : 'light');
      themeBtn.textContent = dark ? '☀' : '☾';
      themeBtn.setAttribute('aria-pressed', String(dark));
      themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    }

    themeBtn.addEventListener('click', function () {
      var dark = root.getAttribute('data-theme') !== 'dark';
      if (reduce || !document.startViewTransition) {
        applyTheme(dark);
        return;
      }

      var buttonRect = themeBtn.getBoundingClientRect();
      root.style.setProperty('--theme-origin-x', buttonRect.left + buttonRect.width / 2 + 'px');
      root.style.setProperty('--theme-origin-y', buttonRect.top + buttonRect.height / 2 + 'px');
      document.startViewTransition(function () {
        applyTheme(dark);
      });
    });
  }

  var menuBtn = document.getElementById('menuBtn');
  var menu = document.getElementById('mobileMenu');

  function setMenu(open) {
    if (!menu || !menuBtn) return;
    menu.classList.toggle('open', open);
    menu.inert = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? '✕' : '≡';
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }

  if (menuBtn && menu) {
    menuBtn.addEventListener('click', function () {
      setMenu(!menu.classList.contains('open'));
    });

    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        setMenu(false);
        menuBtn.focus({ preventScroll: true });
      }
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (certificateDialog && certificateDialog.open) {
      e.preventDefault();
      closeCertificateDialog();
      return;
    }
    if (projectDialog && projectDialog.open) {
      e.preventDefault();
      closeProjectDialog();
      return;
    }
    if (menu && menu.classList.contains('open')) {
      setMenu(false);
      menuBtn && menuBtn.focus({ preventScroll: true });
    }
  });

  window.addEventListener('resize', function () {
    if (window.innerWidth > 820) setMenu(false);
  });

  var pageSections = Array.from(document.querySelectorAll('main > section'));
  var sectionNavigation = Array.from(document.querySelectorAll('.nav-links a, .mobile-menu a'))
    .map(function (link) {
      return { link: link, target: document.getElementById(link.getAttribute('href').slice(1)) };
    })
    .filter(function (item) {
      return item.target;
    });

  function updateNavigationState() {
    var viewportCenter = window.innerHeight * 0.5;
    var activeTarget = sectionNavigation.reduce(function (active, item) {
      var rect = item.target.getBoundingClientRect();
      return rect.top <= viewportCenter && rect.bottom > viewportCenter ? item.target : active;
    }, null);

    sectionNavigation.forEach(function (item) {
      if (item.target === activeTarget) {
        item.link.setAttribute('aria-current', 'location');
      } else {
        item.link.removeAttribute('aria-current');
      }
    });
  }

  function scrollToPageSection(target, behavior) {
    if (!target) return;
    target.scrollIntoView({
      behavior: behavior,
      block: 'start',
      inline: 'nearest'
    });
  }

  document.querySelectorAll('[data-target]').forEach(function (button) {
    button.addEventListener('click', function () {
      var target = document.querySelector(button.getAttribute('data-target'));
      scrollToPageSection(target, reduce ? 'auto' : 'smooth');
    });
  });

  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (event) {
      var targetId = link.getAttribute('href');
      if (!targetId || targetId === '#') return;
      var target = document.querySelector(targetId);
      if (!target) return;
      event.preventDefault();
      scrollToPageSection(target, reduce ? 'auto' : 'smooth');
    });
  });

  var contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', async function (event) {
      event.preventDefault();
      var formData = new FormData(contactForm);
      var status = contactForm.querySelector('.form-status');
      var submitButton = contactForm.querySelector('[type="submit"]');
      var requiredFields = ['name', 'email', 'subject', 'message'];
      var valid = true;

      requiredFields.forEach(function (key) {
        var field = contactForm.querySelector('[name="' + key + '"]');
        if (!field || !field.value.trim()) {
          valid = false;
        }
      });

      var emailField = contactForm.querySelector('[name="email"]');
      if (emailField && !emailField.checkValidity()) {
        valid = false;
      }

      if (!valid) {
        if (status) status.textContent = 'Please complete all fields before sending.';
        return;
      }

      if (submitButton) {
        submitButton.disabled = true;
        submitButton.setAttribute('aria-busy', 'true');
      }
      if (status) status.textContent = 'Sending your inquiry...';

      var isLocalFile = window.location.protocol === 'file:';
      if (isLocalFile) {
        var name = formData.get('name').trim();
        var email = formData.get('email').trim();
        var subject = formData.get('subject').trim();
        var message = formData.get('message').trim();
        var mailtoSubject = encodeURIComponent('Portfolio inquiry: ' + subject);
        var mailtoBody = encodeURIComponent('Name: ' + name + '\nEmail: ' + email + '\n\n' + message);
        if (status) status.textContent = 'Your email application is opening with the inquiry.';
        window.location.href = 'mailto:rahmatsuryaputradilaga20@gmail.com?subject=' + mailtoSubject + '&body=' + mailtoBody;
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.removeAttribute('aria-busy');
        }
        return;
      }

      try {
        var response = await fetch('https://formsubmit.co/ajax/rahmatsuryaputradilaga20@gmail.com', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify(Object.fromEntries(formData.entries()))
        });
        var result = await response.json();

        if (!response.ok || result.success === false || result.success === 'false') {
          throw new Error('FormSubmit did not accept the inquiry.');
        }

        if (status) status.textContent = 'Your inquiry has been sent. Thank you for reaching out.';
        contactForm.reset();
      } catch (error) {
        if (status) status.textContent = 'We could not send your inquiry. Please try again or email rahmatsuryaputradilaga20@gmail.com.';
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.removeAttribute('aria-busy');
        }
      }
    });
  }

  var certificationGrid = document.getElementById('certificationGrid');
  var certifications = window.portfolioCertifications;

  function getCertificateText(value) {
    return value === undefined || value === null ? '' : String(value).trim();
  }

  function getCertificateFile(value, certificationId) {
    var path = getCertificateText(value).replace(/\\/g, '/');
    if (!path) return null;

    var segments = path.split('/');
    if (path.indexOf('assets/certificates/') !== 0 || segments.indexOf('..') !== -1 || /[?#%]/.test(path)) {
      throw new Error('Certificate path for "' + certificationId + '" must be a local file under assets/certificates/.');
    }

    var extension = path.slice(path.lastIndexOf('.') + 1).toLowerCase();
    if (['pdf', 'png', 'jpg', 'jpeg', 'webp'].indexOf(extension) === -1) {
      throw new Error('Unsupported certificate file type for "' + certificationId + '". Use PDF, PNG, JPG, or WebP.');
    }

    return { path: path, type: extension === 'pdf' ? 'pdf' : 'image' };
  }

  function getVerificationUrl(value, certificationId) {
    var url = getCertificateText(value);
    if (!url) return '';

    var parsed;
    try {
      parsed = new URL(url);
    } catch (error) {
      throw new Error('Verification URL for "' + certificationId + '" must be a valid absolute URL.');
    }

    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('Verification URL for "' + certificationId + '" must use HTTP or HTTPS.');
    }
    return parsed.href;
  }

  function appendCertificateMeta(container, label, value) {
    if (!value) return;
    var entry = document.createElement('div');
    var term = document.createElement('dt');
    var detail = document.createElement('dd');
    term.textContent = label;
    detail.textContent = value;
    entry.appendChild(term);
    entry.appendChild(detail);
    container.appendChild(entry);
  }

  if (certificationGrid) {
    if (!Array.isArray(certifications)) {
      throw new Error('Certification data did not load. Check assets/js/certifications-data.js.');
    }

    certifications.forEach(function (certification) {
      if (!certification || !certification.id || !certification.name || !certification.issuer || !certification.category) {
        throw new Error('Each certification needs an id, name, issuer, and category.');
      }

      var file = getCertificateFile(certification.certificateFile, certification.id);
      var verificationUrl = getVerificationUrl(certification.verificationUrl, certification.id);
      var card = document.createElement('li');
      card.className = 'certification-card reveal';
      card.setAttribute('data-certification-id', certification.id);

      var preview = document.createElement('button');
      preview.type = 'button';
      preview.className = 'certificate-preview';
      preview.setAttribute('data-certificate-trigger', '');
      preview.setAttribute('aria-label', 'Preview ' + certification.name + ' certificate');

      var previewPlaceholder = document.createElement('span');
      previewPlaceholder.className = 'certificate-preview-placeholder';
      previewPlaceholder.setAttribute('aria-hidden', 'true');
      var previewType = document.createElement('span');
      var previewMessage = document.createElement('span');
      previewType.textContent = file && file.type === 'pdf' ? 'PDF CERTIFICATE' : 'CERTIFICATE PREVIEW';
      previewMessage.textContent = file ? 'Open viewer to preview document' : 'Original document not added';
      previewPlaceholder.appendChild(previewType);
      previewPlaceholder.appendChild(previewMessage);
      preview.appendChild(previewPlaceholder);

      if (file && file.type === 'image') {
        var image = document.createElement('img');
        image.className = 'certificate-card-image';
        image.src = file.path;
        image.alt = '';
        image.loading = 'lazy';
        image.decoding = 'async';
        image.hidden = true;
        image.addEventListener('load', function () {
          image.classList.add('is-loaded');
          image.hidden = false;
          previewPlaceholder.hidden = true;
        }, { once: true });
        image.addEventListener('error', function () {
          previewMessage.textContent = 'Preview unavailable. Check the configured file path.';
        }, { once: true });
        if (image.complete && image.naturalWidth > 0) {
          image.classList.add('is-loaded');
          image.hidden = false;
          previewPlaceholder.hidden = true;
        }
        preview.appendChild(image);
      }

      var content = document.createElement('div');
      content.className = 'certification-card-content';

      var category = document.createElement('p');
      category.className = 'certification-card-category';
      category.textContent = certification.category;

      var title = document.createElement('h3');
      title.textContent = certification.name;

      var description = document.createElement('p');
      description.className = 'certification-card-description';
      description.textContent = getCertificateText(certification.description);

      var issuer = document.createElement('p');
      issuer.className = 'certification-card-issuer';
      issuer.textContent = certification.issuer;

      var date = getCertificateText(certification.issueDate);
      var score = getCertificateText(certification.score);
      var optionalMeta = document.createElement('p');
      optionalMeta.className = 'certification-card-status';
      if (date && score) {
        optionalMeta.textContent = 'ISSUED ' + date + ' · TOEIC ' + score;
      } else if (date) {
        optionalMeta.textContent = 'ISSUED ' + date;
      } else if (score) {
        optionalMeta.textContent = 'TOEIC SCORE ' + score;
      } else {
        optionalMeta.textContent = file ? 'CERTIFICATE FILE AVAILABLE' : 'CERTIFICATE FILE PENDING';
      }

      var actions = document.createElement('div');
      actions.className = 'certification-card-actions';

      var openButton = document.createElement('button');
      openButton.type = 'button';
      openButton.className = 'certificate-open';
      openButton.setAttribute('data-certificate-trigger', '');
      openButton.textContent = 'VIEW CREDENTIAL ↗';

      actions.appendChild(openButton);
      if (verificationUrl) {
        var verifyLink = document.createElement('a');
        verifyLink.className = 'certificate-card-verify';
        verifyLink.href = verificationUrl;
        verifyLink.target = '_blank';
        verifyLink.rel = 'noopener noreferrer';
        verifyLink.textContent = 'VERIFY ↗';
        actions.appendChild(verifyLink);
      }

      content.appendChild(category);
      content.appendChild(title);
      if (description.textContent) content.appendChild(description);
      content.appendChild(issuer);
      content.appendChild(optionalMeta);
      content.appendChild(actions);
      card.appendChild(preview);
      card.appendChild(content);
      certificationGrid.appendChild(card);
    });
  }

  var sectionTitles = document.querySelectorAll('main > section h2:not(.sr-only)');

  if (reduce || !('IntersectionObserver' in window)) {
    pageSections.forEach(function (section) {
      section.classList.add('is-current');
    });
    sectionTitles.forEach(function (title) {
      title.classList.add('is-typed');
    });
    window.addEventListener('scroll', updateNavigationState, { passive: true });
    window.addEventListener('resize', updateNavigationState);
    updateNavigationState();
  } else {
    sectionTitles.forEach(function (title) {
      var text = title.textContent.trim();
      title.setAttribute('aria-label', text);
      title.replaceChildren();

      Array.from(text).forEach(function (character, index) {
        var letter = document.createElement('span');
        letter.className = character === ' ' ? 'typing-space' : 'typing-character';
        letter.setAttribute('aria-hidden', 'true');
        if (character !== ' ') letter.style.setProperty('--character-index', index);
        letter.textContent = character;
        title.appendChild(letter);
      });
    });

    function updateSectionState() {
      var viewportHeight = window.innerHeight;

      pageSections.forEach(function (section) {
        var rect = section.getBoundingClientRect();
        var active = rect.top < viewportHeight * 0.78 && rect.bottom > viewportHeight * 0.22;
        section.classList.toggle('is-current', active);
      });

      sectionTitles.forEach(function (title) {
        var rect = title.getBoundingClientRect();
        var active = rect.top < viewportHeight * 0.84 && rect.bottom > viewportHeight * 0.16;
        title.classList.toggle('is-typed', active);
      });
      updateNavigationState();
    }

    window.addEventListener('scroll', updateSectionState, { passive: true });
    window.addEventListener('resize', updateSectionState);
    updateSectionState();
  }

  var items = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (el) {
      el.classList.add('in');
    });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.15 });

    items.forEach(function (el, i) {
      el.style.transitionDelay = (i % 4) * 60 + 'ms';
      io.observe(el);
    });
  }

  var projectGrid = document.querySelector('.project-grid');
  var projectCards = projectGrid ? Array.from(projectGrid.querySelectorAll('.project-card')) : [];
  var projectDots = Array.from(document.querySelectorAll('.project-dot'));
  var projectCurrent = document.querySelector('.project-current');
  var projectTotal = document.querySelector('.project-total');
  var projectButtons = document.querySelectorAll('[data-project-direction]');
  var projectIndex = 0;
  var projectScrollTimer = null;

  function updateProjectSlide(index) {
    if (!projectGrid || projectCards.length === 0) return;

    projectIndex = (index + projectCards.length) % projectCards.length;
    projectCards[projectIndex].scrollIntoView({
      behavior: reduce ? 'auto' : 'smooth',
      block: 'nearest',
      inline: 'start'
    });

    if (projectCurrent) projectCurrent.textContent = String(projectIndex + 1).padStart(2, '0');
    projectDots.forEach(function (dot, dotIndex) {
      var active = dotIndex === projectIndex;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-current', active ? 'true' : 'false');
    });
  }

  function getProjectIndexFromScroll() {
    if (!projectGrid || projectCards.length === 0) return 0;
    var left = projectGrid.scrollLeft;
    var closest = projectCards.reduce(function (best, card, index) {
      var distance = Math.abs(card.offsetLeft - left);
      return distance < best.distance ? { index: index, distance: distance } : best;
    }, { index: 0, distance: Infinity });
    return closest.index;
  }

  projectButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      var direction = button.getAttribute('data-project-direction') === 'next' ? 1 : -1;
      updateProjectSlide(projectIndex + direction);
    });
  });

  projectDots.forEach(function (dot) {
    dot.addEventListener('click', function () {
      updateProjectSlide(Number(dot.getAttribute('data-project-index')));
    });
  });

  var projectDialog = document.getElementById('projectDialog');
  var projectDialogImage = document.getElementById('projectDialogImage');
  var projectDialogTitle = document.getElementById('projectDialogTitle');
  var projectDialogDescription = document.getElementById('projectDialogDescription');
  var projectDialogEyebrow = document.getElementById('projectDialogEyebrow');
  var projectDialogMeta = document.getElementById('projectDialogMeta');
  var projectDialogLink = document.getElementById('projectDialogLink');
  var projectDialogDetails = document.getElementById('projectDialogDetails');
  var webOrchidDetails = document.getElementById('webOrchidDetails');
  var oceanDynastyDetails = document.getElementById('oceanDynastyDetails');
  var projectDialogPreviewCaption = document.getElementById('projectDialogPreviewCaption');
  var projectDialogClose = projectDialog && projectDialog.querySelector('.project-dialog-close');
  var lastProjectCard = null;
  var certificateDialog = document.getElementById('certificateDialog');
  var certificateDialogClose = certificateDialog && certificateDialog.querySelector('.certificate-dialog-close');
  var certificateDialogTitle = document.getElementById('certificateDialogTitle');
  var certificateDialogIssuer = document.getElementById('certificateDialogIssuer');
  var certificateDialogCategory = document.getElementById('certificateDialogCategory');
  var certificateDialogMeta = document.getElementById('certificateDialogMeta');
  var certificateViewer = document.getElementById('certificateViewer');
  var certificateEmptyState = document.getElementById('certificateEmptyState');
  var certificateEmptyTitle = document.getElementById('certificateEmptyTitle');
  var certificateEmptyMessage = document.getElementById('certificateEmptyMessage');
  var certificateImage = document.getElementById('certificateImage');
  var certificatePdf = document.getElementById('certificatePdf');
  var certificatePdfNote = document.getElementById('certificatePdfNote');
  var certificateZoom = document.getElementById('certificateZoom');
  var certificateDownload = document.getElementById('certificateDownload');
  var certificateVerify = document.getElementById('certificateVerify');
  var lastCertificateTrigger = null;

  function openProjectDialog(card) {
    if (!projectDialog || !projectDialogImage || !projectDialogTitle || !projectDialogDescription || !projectDialogEyebrow || !projectDialogMeta || !projectDialogLink) return;

    var visual = card.querySelector('.project-visual');
    var image = visual ? visual.querySelector('img') : null;
    var title = card.querySelector('h3');
    var description = card.querySelector('.project-content > p');
    var meta = card.querySelector('.project-meta');
    var link = card.querySelector('.project-link');

    if (!image || !title || !description || !meta || !link) return;

    projectDialogImage.src = image.src;
    projectDialogImage.alt = image.alt;
    projectDialogTitle.textContent = title.textContent;
    projectDialogDescription.textContent = description.textContent;
    var caseStudy = link.getAttribute('data-project-case-study');
    projectDialog.setAttribute('data-project-case-study', caseStudy || '');
    projectDialogEyebrow.textContent = link.getAttribute('data-project-eyebrow') || 'SELECTED PROJECT · ' + card.querySelector('.project-topline span:first-child').textContent;
    projectDialogMeta.replaceChildren();
    if (projectDialogDetails) projectDialogDetails.hidden = caseStudy !== 'rideflow';
    if (webOrchidDetails) webOrchidDetails.hidden = caseStudy !== 'web-orchid';
    if (oceanDynastyDetails) oceanDynastyDetails.hidden = caseStudy !== 'ocean-dynasty-bali';
    if (projectDialogPreviewCaption) projectDialogPreviewCaption.hidden = caseStudy !== 'rideflow';
    projectDialogLink.hidden = false;

    Array.from(meta.children).forEach(function (tag) {
      var span = document.createElement('span');
      span.textContent = tag.textContent;
      projectDialogMeta.appendChild(span);
    });

    if (caseStudy === 'ocean-dynasty-bali') {
      projectDialogLink.href = 'https://ocean-dynasty-bali.vercel.app/';
      projectDialogLink.textContent = 'LIVE PREVIEW ↗';
    } else if (caseStudy === 'web-orchid') {
      projectDialogLink.href = link.href;
      projectDialogLink.textContent = 'VIEW SOURCE ON GITHUB ↗';
    } else {
      projectDialogLink.href = link.href;
      projectDialogLink.textContent = 'VIEW SOURCE ON GITHUB ↗';
    }
    lastProjectCard = card;
    projectDialog.showModal();
    document.body.style.overflow = 'hidden';
    projectDialogClose && projectDialogClose.focus();
  }

  function closeProjectDialog() {
    if (!projectDialog) return;
    projectDialog.close();
    document.body.style.overflow = '';
    if (lastProjectCard) lastProjectCard.querySelector('.project-visual')?.focus({ preventScroll: true });
  }

  function openCertificateDialog(certification, trigger) {
    if (!certificateDialog || !certificateViewer || !certificateEmptyState || !certificateImage || !certificatePdf) return;

    var file = getCertificateFile(certification.certificateFile, certification.id);
    var verificationUrl = getVerificationUrl(certification.verificationUrl, certification.id);
    certificateDialogTitle.textContent = certification.name;
    certificateDialogIssuer.textContent = certification.issuer;
    certificateDialogCategory.textContent = certification.category;
    certificateDialogMeta.replaceChildren();
    appendCertificateMeta(certificateDialogMeta, 'Certification date', getCertificateText(certification.issueDate));
    appendCertificateMeta(certificateDialogMeta, 'Credential ID', getCertificateText(certification.credentialId));
    if (certification.id === 'toeic') {
      appendCertificateMeta(certificateDialogMeta, 'TOEIC score', getCertificateText(certification.score));
    }
    certificateDialogMeta.hidden = certificateDialogMeta.childElementCount === 0;

    certificateViewer.classList.remove('is-zoomed');
    certificateZoom.hidden = true;
    certificateZoom.textContent = 'ZOOM IN';
    certificateZoom.setAttribute('aria-pressed', 'false');
    certificateDownload.hidden = true;
    certificateDownload.removeAttribute('href');
    certificateVerify.hidden = !verificationUrl;
    certificateVerify.href = verificationUrl || '#';
    certificatePdfNote.hidden = true;
    certificatePdf.hidden = true;
    certificatePdf.removeAttribute('src');
    certificateImage.hidden = true;
    certificateImage.classList.remove('is-loaded');
    certificateImage.removeAttribute('src');
    certificateImage.alt = '';
    certificateEmptyState.hidden = false;
    certificateEmptyTitle.textContent = 'Original document not added yet';
    certificateEmptyMessage.textContent = 'Add the original file under assets/certificates/ and set certificateFile in assets/js/certifications-data.js. No sample certificate is shown.';

    if (file && file.type === 'image') {
      certificateEmptyTitle.textContent = 'Loading certificate preview';
      certificateEmptyMessage.textContent = 'The original certificate file is loading.';
      certificateImage.alt = certification.name + ' certificate';
      certificateImage.onload = function () {
        certificateImage.classList.add('is-loaded');
        certificateImage.hidden = false;
        certificateEmptyState.hidden = true;
        certificateZoom.hidden = false;
        certificateDownload.href = file.path;
        certificateDownload.hidden = false;
      };
      certificateImage.onerror = function () {
        certificateImage.hidden = true;
        certificateEmptyTitle.textContent = 'Certificate preview unavailable';
        certificateEmptyMessage.textContent = 'Check that the configured file exists under assets/certificates/.';
      };
      certificateImage.src = file.path;
      if (certificateImage.complete) {
        if (certificateImage.naturalWidth > 0) certificateImage.onload();
        else certificateImage.onerror();
      }
    } else if (file && file.type === 'pdf') {
      certificateEmptyState.hidden = true;
      certificatePdf.src = file.path;
      certificatePdf.hidden = false;
      certificatePdfNote.hidden = false;
      certificateDownload.href = file.path;
      certificateDownload.hidden = false;
    }

    lastCertificateTrigger = trigger;
    certificateDialog.showModal();
    document.body.style.overflow = 'hidden';
    certificateDialogClose && certificateDialogClose.focus();
  }

  function closeCertificateDialog() {
    if (!certificateDialog || !certificateDialog.open) return;
    certificateDialog.close();
    document.body.style.overflow = '';
    certificateViewer && certificateViewer.classList.remove('is-zoomed');
    if (lastCertificateTrigger) lastCertificateTrigger.focus({ preventScroll: true });
  }

  document.querySelectorAll('.project-visual').forEach(function (visual) {
    visual.setAttribute('tabindex', '0');
    visual.setAttribute('role', 'button');
    visual.setAttribute('aria-label', 'Buka detail proyek');
    visual.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      openProjectDialog(visual.closest('.project-card'));
    });
    visual.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openProjectDialog(visual.closest('.project-card'));
      }
    });
  });

  document.querySelectorAll('.project-link[data-project-case-study]').forEach(function (link) {
    link.addEventListener('click', function (event) {
      event.preventDefault();
      openProjectDialog(link.closest('.project-card'));
    });
  });

  document.querySelectorAll('[data-ocean-preview]').forEach(function (trigger) {
    trigger.addEventListener('click', function () {
      if (!projectDialogImage) return;
      projectDialogImage.src = trigger.getAttribute('data-ocean-preview');
      projectDialogImage.alt = trigger.querySelector('img')?.alt || 'Ocean Dynasty Bali project preview';
      projectDialogImage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
  });

  projectDialogClose && projectDialogClose.addEventListener('click', closeProjectDialog);
  projectDialog && projectDialog.addEventListener('cancel', function (event) {
    event.preventDefault();
    closeProjectDialog();
  });
  projectDialog && projectDialog.addEventListener('click', function (event) {
    if (event.target === projectDialog) closeProjectDialog();
  });
  projectDialog && projectDialog.addEventListener('close', function () {
    document.body.style.overflow = '';
  });

  document.querySelectorAll('.certification-card [data-certificate-trigger]').forEach(function (trigger) {
    trigger.addEventListener('click', function () {
      var card = trigger.closest('.certification-card');
      var certification = certifications.find(function (item) {
        return item.id === card.getAttribute('data-certification-id');
      });
      if (!certification) {
        console.error('Unable to find the certification data for this card.');
        return;
      }
      openCertificateDialog(certification, trigger);
    });
  });

  certificateDialogClose && certificateDialogClose.addEventListener('click', closeCertificateDialog);
  certificateDialog && certificateDialog.addEventListener('cancel', function (event) {
    event.preventDefault();
    closeCertificateDialog();
  });
  certificateDialog && certificateDialog.addEventListener('click', function (event) {
    if (event.target === certificateDialog) closeCertificateDialog();
  });
  certificateDialog && certificateDialog.addEventListener('close', function () {
    document.body.style.overflow = '';
  });

  certificateZoom && certificateZoom.addEventListener('click', function () {
    var zoomed = !certificateViewer.classList.contains('is-zoomed');
    certificateViewer.classList.toggle('is-zoomed', zoomed);
    certificateZoom.setAttribute('aria-pressed', String(zoomed));
    certificateZoom.textContent = zoomed ? 'ZOOM OUT' : 'ZOOM IN';
  });

  if (projectGrid) {
    projectGrid.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        updateProjectSlide(projectIndex + 1);
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        updateProjectSlide(projectIndex - 1);
      }
    });

    projectGrid.addEventListener('scroll', function () {
      if (projectScrollTimer) window.clearTimeout(projectScrollTimer);
      projectScrollTimer = window.setTimeout(function () {
        projectIndex = getProjectIndexFromScroll();
        if (projectCurrent) projectCurrent.textContent = String(projectIndex + 1).padStart(2, '0');
        projectDots.forEach(function (dot, dotIndex) {
          var active = dotIndex === projectIndex;
          dot.classList.toggle('is-active', active);
          dot.setAttribute('aria-current', active ? 'true' : 'false');
        });
      }, 80);
    }, { passive: true });
  }

  if (projectTotal) projectTotal.textContent = String(projectCards.length).padStart(2, '0');
})();
