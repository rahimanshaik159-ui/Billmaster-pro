import { auth } from "./firebase.js";

import {
  signInWithEmailAndPassword,
   onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";

onAuthStateChanged(auth, (user) => {

  if (user) {

    window.location.href = "mainpage.html";

  }

});
document.getElementById("loginBtn").onclick = async () => {

  const email =
    document.getElementById("email").value;

  const password =
    document.getElementById("password").value;

  try {

    await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    window.location.href = "mainpage.html";

  } catch (error) {

    alert(error.message);

  }

};