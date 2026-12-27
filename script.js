/* =========================================================
   Student Enrollment System - JavaScript
   Features:
   - Form validation (required fields, email, 10-digit mobile)
   - Add, Edit, and Delete student records
   - Search and filter by department
   - Save and load records using browser LocalStorage
   ========================================================= */

// Key used to store student records inside browser LocalStorage
const STORAGE_KEY = "studentEnrollmentRecords";

// Application state
let students = [];
let editingStudentId = null;
let pendingDeleteId = null;
let statusTimer = null;

// ---------- 1. Select HTML Elements ----------
const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");

const enrollmentForm = document.getElementById("enrollmentForm");
const formHeading = document.getElementById("formHeading");
const formSubtitle = document.getElementById("formSubtitle");
const editNotice = document.getElementById("editNotice");
const editingStudentName = document.getElementById("editingStudentName");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const submitBtn = document.getElementById("submitBtn");
const resetBtn = document.getElementById("resetBtn");

// Form input fields
const fullNameInput = document.getElementById("fullName");
const dobInput = document.getElementById("dob");
const emailInput = document.getElementById("email");
const mobileInput = document.getElementById("mobile");
const departmentSelect = document.getElementById("department");
const courseNameInput = document.getElementById("courseName");
const academicYearSelect = document.getElementById("academicYear");
const addressInput = document.getElementById("address");

// Status message banner
const statusMessage = document.getElementById("statusMessage");
const statusText = document.getElementById("statusText");
const closeStatusBtn = document.getElementById("closeStatusBtn");

// Table, counters, and filters
const totalStudentsCount = document.getElementById("totalStudentsCount");
const tableCountText = document.getElementById("tableCountText");
const studentTableBody = document.getElementById("studentTableBody");
const emptyState = document.getElementById("emptyState");
const emptyTitle = document.getElementById("emptyTitle");
const emptyText = document.getElementById("emptyText");
const emptyEnrollLink = document.getElementById("emptyEnrollLink");
const searchInput = document.getElementById("searchInput");
const filterDepartment = document.getElementById("filterDepartment");

// Delete confirmation modal elements
const deleteModal = document.getElementById("deleteModal");
const deleteStudentName = document.getElementById("deleteStudentName");
const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");
const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");

// ---------- 2. LocalStorage Helper Functions ----------
// Load saved students when the page opens
function loadStudentsFromStorage() {
  try {
    const savedData = localStorage.getItem(STORAGE_KEY);
    if (!savedData) {
      return [];
    }
    const parsedData = JSON.parse(savedData);
    return Array.isArray(parsedData) ? parsedData : [];
  } catch (error) {
    // If LocalStorage data is unreadable, start with an empty list
    return [];
  }
}

// Save the current students array to LocalStorage
function saveStudentsToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
  } catch (error) {
    showStatusMessage("Could not save to browser storage. Please check browser settings.");
  }
}

// Generate a simple unique ID for each new student record
function generateId() {
  return "stu-" + Date.now() + "-" + Math.floor(Math.random() * 10000);
}

// ---------- 3. Status Message Helper ----------
function showStatusMessage(message) {
  statusText.textContent = message;
  statusMessage.classList.remove("hidden");

  // Clear any previous auto-hide timer
  if (statusTimer) {
    clearTimeout(statusTimer);
  }

  // Automatically hide the banner after 6 seconds
  statusTimer = setTimeout(() => {
    statusMessage.classList.add("hidden");
  }, 6000);
}

function hideStatusMessage() {
  statusMessage.classList.add("hidden");
  if (statusTimer) {
    clearTimeout(statusTimer);
    statusTimer = null;
  }
}

// ---------- 4. Form Validation Helpers ----------
// Get the currently selected gender radio value
function getSelectedGender() {
  const checkedRadio = document.querySelector('input[name="gender"]:checked');
  return checkedRadio ? checkedRadio.value : "";
}

// Set a gender radio option programmatically (used during Edit)
function setSelectedGender(value) {
  const radios = document.querySelectorAll('input[name="gender"]');
  radios.forEach((radio) => {
    radio.checked = radio.value === value;
  });
}

// Display an error message beneath a specific form field
function setFieldError(errorElementId, message) {
  const errorElement = document.getElementById(errorElementId);
  if (!errorElement) return;

  errorElement.textContent = message;
  const formGroup = errorElement.closest(".form-group");
  if (formGroup) {
    if (message) {
      formGroup.classList.add("has-error");
    } else {
      formGroup.classList.remove("has-error");
    }
  }
}

// Clear all validation errors from the form
function clearAllErrors() {
  const errorIds = [
    "fullNameError",
    "dobError",
    "genderError",
    "emailError",
    "mobileError",
    "departmentError",
    "courseNameError",
    "academicYearError",
    "addressError",
  ];
  errorIds.forEach((id) => setFieldError(id, ""));
}

// Check if email format is valid
function isValidEmail(email) {
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  return emailPattern.test(email);
}

// Check if mobile number has exactly 10 digits (ignores spaces or dashes)
function isValidMobile(mobile) {
  const digitsOnly = mobile.replace(/[\s-]/g, "");
  return /^\d{10}$/.test(digitsOnly);
}

// Validate all fields in the enrollment form
function validateForm() {
  clearAllErrors();

  let isValid = true;
  let firstInvalidElement = null;

  function markInvalid(errorId, message, inputElement) {
    setFieldError(errorId, message);
    isValid = false;
    if (!firstInvalidElement && inputElement) {
      firstInvalidElement = inputElement;
    }
  }

  // Full Name validation
  const fullName = fullNameInput.value.trim();
  if (!fullName) {
    markInvalid("fullNameError", "Please enter the student's full name.", fullNameInput);
  } else if (fullName.length < 2) {
    markInvalid("fullNameError", "Full name must be at least 2 characters.", fullNameInput);
  }

  // Date of Birth validation (required and cannot be in the future)
  const dob = dobInput.value;
  if (!dob) {
    markInvalid("dobError", "Please select a date of birth.", dobInput);
  } else {
    const today = new Date();
    const todayStr =
      today.getFullYear() +
      "-" +
      String(today.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(today.getDate()).padStart(2, "0");
    if (dob > todayStr) {
      markInvalid("dobError", "Date of birth cannot be in the future.", dobInput);
    }
  }

  // Gender validation
  const gender = getSelectedGender();
  if (!gender) {
    markInvalid(
      "genderError",
      "Please select a gender.",
      document.getElementById("genderMale")
    );
  }

  // Email validation
  const email = emailInput.value.trim();
  if (!email) {
    markInvalid("emailError", "Please enter an email address.", emailInput);
  } else if (!isValidEmail(email)) {
    markInvalid("emailError", "Please enter a valid email address (e.g., name@example.com).", emailInput);
  }

  // Mobile Number validation
  const mobile = mobileInput.value.trim();
  if (!mobile) {
    markInvalid("mobileError", "Please enter a mobile number.", mobileInput);
  } else if (!isValidMobile(mobile)) {
    markInvalid("mobileError", "Please enter a valid 10-digit mobile number.", mobileInput);
  }

  // Department validation
  if (!departmentSelect.value) {
    markInvalid("departmentError", "Please select a department.", departmentSelect);
  }

  // Course Name validation
  if (!courseNameInput.value.trim()) {
    markInvalid("courseNameError", "Please enter the course name.", courseNameInput);
  }

  // Academic Year validation
  if (!academicYearSelect.value) {
    markInvalid("academicYearError", "Please select an academic year.", academicYearSelect);
  }

  // Address validation
  const address = addressInput.value.trim();
  if (!address) {
    markInvalid("addressError", "Please enter the residential address.", addressInput);
  } else if (address.length < 5) {
    markInvalid("addressError", "Please enter a complete address.", addressInput);
  }

  // Move focus to the first field that needs attention
  if (firstInvalidElement) {
    firstInvalidElement.focus();
  }

  return isValid;
}

// ---------- 5. Format Date for Display ----------
function formatDate(isoDate) {
  if (!isoDate) return "";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return parts[2] + "/" + parts[1] + "/" + parts[0];
}

// ---------- 6. Render Student Details Table ----------
function getFilteredStudents() {
  const query = searchInput.value.trim().toLowerCase();
  const selectedDept = filterDepartment.value;

  return students.filter((student) => {
    const matchesDepartment =
      selectedDept === "All" || student.department === selectedDept;

    const matchesSearch =
      !query ||
      student.fullName.toLowerCase().includes(query) ||
      student.email.toLowerCase().includes(query) ||
      student.courseName.toLowerCase().includes(query) ||
      student.mobile.toLowerCase().includes(query);

    return matchesDepartment && matchesSearch;
  });
}

function renderStudentsTable() {
  const filteredStudents = getFilteredStudents();

  // Update total counter in the hero overview strip
  totalStudentsCount.textContent = String(students.length);

  // Update subtitle count above the table
  if (students.length === 0) {
    tableCountText.textContent = "Showing 0 enrolled students.";
  } else if (filteredStudents.length === students.length) {
    tableCountText.textContent =
      "Showing " +
      students.length +
      (students.length === 1 ? " enrolled student." : " enrolled students.");
  } else {
    tableCountText.textContent =
      "Showing " +
      filteredStudents.length +
      " of " +
      students.length +
      " enrolled students.";
  }

  // Clear existing rows before redrawing
  studentTableBody.innerHTML = "";

  // Show empty state if there are no records to display
  if (filteredStudents.length === 0) {
    emptyState.classList.remove("hidden");
    if (students.length === 0) {
      emptyTitle.textContent = "No students enrolled yet";
      emptyText.textContent =
        "Use the Student Enrollment Form above to add your first student record.";
      emptyEnrollLink.classList.remove("hidden");
    } else {
      emptyTitle.textContent = "No matching records found";
      emptyText.textContent =
        "Try clearing the search box or choosing a different department.";
      emptyEnrollLink.classList.add("hidden");
    }
    return;
  }

  emptyState.classList.add("hidden");

  // Build each table row safely using textContent
  filteredStudents.forEach((student, index) => {
    const row = document.createElement("tr");

    // Helper to create a cell cleanly
    function addCell(text, className) {
      const cell = document.createElement("td");
      cell.textContent = text;
      if (className) {
        cell.className = className;
      }
      row.appendChild(cell);
    }

    addCell(String(index + 1), "tabular-nums");
    addCell(student.fullName, "student-name-cell");
    addCell(formatDate(student.dob), "tabular-nums");
    addCell(student.gender);
    addCell(student.email);
    addCell(student.mobile, "tabular-nums");
    addCell(student.department);
    addCell(student.courseName);
    addCell(student.academicYear, "tabular-nums");
    addCell(student.address, "address-cell");

    // Action buttons cell (Edit & Delete)
    const actionsCell = document.createElement("td");
    actionsCell.className = "actions-col";

    const actionsWrapper = document.createElement("div");
    actionsWrapper.className = "table-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "btn btn-edit";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => startEditStudent(student.id));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "btn btn-delete";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => openDeleteModal(student.id));

    actionsWrapper.appendChild(editButton);
    actionsWrapper.appendChild(deleteButton);
    actionsCell.appendChild(actionsWrapper);
    row.appendChild(actionsCell);

    studentTableBody.appendChild(row);
  });
}

// ---------- 7. Add & Edit Student Logic ----------
function resetFormState() {
  enrollmentForm.reset();
  clearAllErrors();
  editingStudentId = null;

  // Restore default form headings and button text
  formHeading.textContent = "Student Enrollment Form";
  formSubtitle.textContent =
    "Please fill in all required fields below to register a student.";
  submitBtn.textContent = "Submit Enrollment";
  editNotice.classList.add("hidden");
  editingStudentName.textContent = "";
}

function handleFormSubmit(event) {
  event.preventDefault();

  // Stop if validation fails
  if (!validateForm()) {
    return;
  }

  // Collect cleaned form values
  const studentData = {
    fullName: fullNameInput.value.trim(),
    dob: dobInput.value,
    gender: getSelectedGender(),
    email: emailInput.value.trim(),
    mobile: mobileInput.value.replace(/[\s-]/g, ""),
    department: departmentSelect.value,
    courseName: courseNameInput.value.trim(),
    academicYear: academicYearSelect.value,
    address: addressInput.value.trim(),
  };

  if (editingStudentId) {
    // Update an existing student record
    const index = students.findIndex((item) => item.id === editingStudentId);
    if (index !== -1) {
      students[index] = {
        id: editingStudentId,
        ...studentData,
      };
      saveStudentsToStorage();
      renderStudentsTable();
      showStatusMessage(
        "Updated student record for " + studentData.fullName + " successfully."
      );
    }
    resetFormState();
  } else {
    // Add a new student record at the top of the list
    const newStudent = {
      id: generateId(),
      ...studentData,
    };
    students.unshift(newStudent);
    saveStudentsToStorage();
    renderStudentsTable();
    resetFormState();
    showStatusMessage(
      "Registration successful! " +
        studentData.fullName +
        " has been enrolled in " +
        studentData.department +
        "."
    );
  }

  // Scroll smoothly to show the success banner and student table
  statusMessage.scrollIntoView({ behavior: "smooth", block: "center" });
}

function startEditStudent(id) {
  const student = students.find((item) => item.id === id);
  if (!student) return;

  editingStudentId = student.id;
  clearAllErrors();

  // Populate form inputs with the selected student's details
  fullNameInput.value = student.fullName;
  dobInput.value = student.dob;
  setSelectedGender(student.gender);
  emailInput.value = student.email;
  mobileInput.value = student.mobile;
  departmentSelect.value = student.department;
  courseNameInput.value = student.courseName;
  academicYearSelect.value = student.academicYear;
  addressInput.value = student.address;

  // Update form UI to clearly indicate Edit mode
  formHeading.textContent = "Edit Student Details";
  formSubtitle.textContent =
    "Update the information below and click Update Student to save changes.";
  submitBtn.textContent = "Update Student";
  editingStudentName.textContent = student.fullName;
  editNotice.classList.remove("hidden");

  // Scroll smoothly to the enrollment form
  document.getElementById("enroll").scrollIntoView({ behavior: "smooth" });
  fullNameInput.focus({ preventScroll: true });
}

// ---------- 8. Delete Confirmation Modal Logic ----------
function openDeleteModal(id) {
  const student = students.find((item) => item.id === id);
  if (!student) return;

  pendingDeleteId = id;
  deleteStudentName.textContent = student.fullName;
  deleteModal.classList.remove("hidden");
  cancelDeleteBtn.focus();
}

function closeDeleteModal() {
  pendingDeleteId = null;
  deleteModal.classList.add("hidden");
}

function confirmDeleteStudent() {
  if (!pendingDeleteId) return;

  const target = students.find((item) => item.id === pendingDeleteId);
  const removedName = target ? target.fullName : "Student";

  students = students.filter((item) => item.id !== pendingDeleteId);

  // If the deleted student was being edited, exit edit mode cleanly
  if (editingStudentId === pendingDeleteId) {
    resetFormState();
  }

  saveStudentsToStorage();
  renderStudentsTable();
  closeDeleteModal();
  showStatusMessage("Deleted record for " + removedName + ".");
}

// ---------- 9. Event Listeners ----------
// Toggle mobile navigation menu
menuToggle.addEventListener("click", () => {
  const isOpen = mainNav.classList.toggle("is-open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

// Close mobile menu when a nav link is clicked
mainNav.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", () => {
    mainNav.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

// Form submit, reset, and cancel edit
enrollmentForm.addEventListener("submit", handleFormSubmit);
resetBtn.addEventListener("click", () => {
  // Let browser reset finish, then clear custom state and errors
  setTimeout(resetFormState, 0);
});
cancelEditBtn.addEventListener("click", resetFormState);

// Dismiss success banner
closeStatusBtn.addEventListener("click", hideStatusMessage);

// Clear individual field error as soon as the user types or changes value
const fieldErrorMap = [
  [fullNameInput, "fullNameError", "input"],
  [dobInput, "dobError", "change"],
  [emailInput, "emailError", "input"],
  [mobileInput, "mobileError", "input"],
  [departmentSelect, "departmentError", "change"],
  [courseNameInput, "courseNameError", "input"],
  [academicYearSelect, "academicYearError", "change"],
  [addressInput, "addressError", "input"],
];

fieldErrorMap.forEach(([element, errorId, eventName]) => {
  element.addEventListener(eventName, () => setFieldError(errorId, ""));
});

document.querySelectorAll('input[name="gender"]').forEach((radio) => {
  radio.addEventListener("change", () => setFieldError("genderError", ""));
});

// Search and filter table in real time
searchInput.addEventListener("input", renderStudentsTable);
filterDepartment.addEventListener("change", renderStudentsTable);

// Modal button and keyboard controls
cancelDeleteBtn.addEventListener("click", closeDeleteModal);
confirmDeleteBtn.addEventListener("click", confirmDeleteStudent);

// Close modal when clicking outside the modal box
deleteModal.addEventListener("click", (event) => {
  if (event.target === deleteModal) {
    closeDeleteModal();
  }
});

// Close modal with the Escape key
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !deleteModal.classList.contains("hidden")) {
    closeDeleteModal();
  }
});

// ---------- 10. Initialize Application ----------
// Prevent choosing a future date of birth in the date picker
(function setMaxDateOfBirth() {
  const today = new Date();
  const maxDate =
    today.getFullYear() +
    "-" +
    String(today.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(today.getDate()).padStart(2, "0");
  dobInput.setAttribute("max", maxDate);
})();

// Load previously saved students and display them right away
students = loadStudentsFromStorage();
renderStudentsTable();
