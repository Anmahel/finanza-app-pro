const number = [1, 30]
// const number = [15 , 21]
// const IP_COMPU = `192.168.${number[0]}.${number[1]}`; // <--- Pon la IP real 
// que te dio el ipconfig
// const Url = `http://${IP_COMPU}:5000`;
const Url = "https://anmahel.pythonanywhere.com";
export const Routes = {
    // esto es para ver home
    BaseUrl: Url, // Asegúrate que esta sea tu IP/Puerto correcto
    Balance: Url + '/api/balance',
    Categorias: Url + "/api/categorias_lista",

    // para la torta
    Torta: Url + '/api/balance_detallado',
    Resumen_anual: Url + '/api/resumen_anual',
    TortaDetalle: Url + "/api/detalle_grafico/",
    Cambios: Url + '/api/torta',

    // esto es para guardar
    Parcelas: Url + '/api/parcelas',

    // ingreso
    Ingresos: Url + '/api/ingresos/agregar',
    ingresos_lista: Url + '/api/ingresos/lista',

    // parcelas
    Ag_parcelas: Url + '/api/parcelas/agregar',
    Listar_Parcelas: Url + '/api/parcelas/lista',
    Listar_Parcelas_activas: Url + '/api/parcelas/activas',

    // gastos fijos
    Ag_Servicios: Url + '/api/gastos_fijos/agregar', // Cambiado para coincidir con @app.route
    Listar_Servicios: Url + '/api/gastos_fijos',     // Cambiado para coincidir con @app.route
    Eli_Servicios: Url + '/api/gastos_fijos/eliminar/', // Sin el <int:id>, se concatena en el fetch
    pagar_Servicios: Url + '/api/servicios/pagar/',// Sin el <int:id>, se concatena en el fetch
    Edi_Servicios: Url + '/api/gastos_fijos/editar/', // Ruta para editar servicios

    // gastos 
    Listar_Gastos: Url + "/api/gastos/lista",
    Ag_gastos: Url + "/api/gastos/agregar",
    Eli_gastos: Url + "/api/gastos/eliminar/", // Para concatenar el ID
    Edi_gastos: Url + "/api/gastos/editar/",   // Para concatenar el ID
    // fin de los gastos
}

