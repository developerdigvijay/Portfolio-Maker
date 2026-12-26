const designNames = { template1: 'Minimal', template2: 'Professional', template3: 'Modern' };

// A fragment follows the guest redirect to login without storing a preference across tabs.
function requestedDesign() {
  const id = location.hash.slice(1);
  return Object.hasOwn(designNames, id) ? id : null;
}
