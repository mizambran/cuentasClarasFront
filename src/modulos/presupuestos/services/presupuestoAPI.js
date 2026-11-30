const URLBASE = import.meta.env.VITE_API_URL;

export const listarPresupuesto = async (anio) => {
  try {
    const token = localStorage.getItem('tokenCC');
    const respuesta = await fetch(`${URLBASE}/presupuestos?anio=${anio}`, {
      method: 'GET',
      headers: {
        'Content-type': 'Application/json',
        'Authorization': `Bearer ${token}`
      }
    });
    const resultado = await respuesta.json();
    if (!respuesta.ok) {
      throw new Error(resultado.mensaje || "Algo salió mal en la petición");
    }
    return resultado;
  } catch (error) {
    console.error("Algo salió mal en el catch", error);
    throw error;
  }
};

export const guardarPresupuesto = async (datosPresupuesto) => {
  try {
    const token = localStorage.getItem('tokenCC');
    const respuesta = await fetch(`${URLBASE}/presupuestos`, {
      method: 'POST',
      headers: {
        'Content-type': 'Application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(datosPresupuesto)
    });
    const resultado = await respuesta.json();
    if (!respuesta.ok) {
      throw new Error(resultado.mensaje || "Algo salió mal en la petición");
    }
    return resultado;
  } catch (error) {
    console.error("Algo salió mal en el catch", error);
    throw error;
  }
};