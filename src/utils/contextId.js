export const getOrCreateContextID = () => {
  let contextID = localStorage.getItem('pegaContextID');
  if (!contextID) {
    contextID = crypto.randomUUID();
    localStorage.setItem('pegaContextID', contextID);
  }
  return contextID;
};
