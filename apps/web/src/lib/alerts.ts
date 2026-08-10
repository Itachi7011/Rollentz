import Swal from "sweetalert2";

export function showAdminRestrictedWarning() {
  return Swal.fire({
    icon: "warning",
    title: "Restricted area",
    text: "This section is reserved for authenticated Rollentz administrators. If you believe you should have access, sign in with your admin account.",
    confirmButtonText: "Go to admin sign in",
    showCancelButton: true,
    cancelButtonText: "Cancel",
    confirmButtonColor: "var(--color-primary)",
    background: "var(--color-surface)",
    color: "var(--color-text)",
  });
}
