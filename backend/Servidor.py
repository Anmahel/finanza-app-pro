from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3
from datetime import datetime, timedelta, date
import jwt
import bcrypt
from flask_mail import Mail, Message
import random
import string
# python -m venv .venv
# .venv\Scripts\activate
# pip install flask flask-cors flask-mail python-dotenv
# uv run --active Servidor.py
# python V = 3.14

app = Flask(__name__)

# ==========================================
# CONFIGURACIÓN DE CORS
# ==========================================
# Permite que el servidor reciba peticiones desde cualquier sitio (celular, Vercel, etc.)
CORS(app, resources={r"/*": {"origins": "*"}})

# ==========================================
# CONFIGURACIÓN DE BASE DE DATOS (PythonAnywhere)
# ==========================================
# Cambia esta variable a tu ruta absoluta en PythonAnywhere.
# Ejemplo: DB_PATH = '/home/tu_usuario/tu_proyecto/finanza_app.db'
DB_PATH = 'finanza.db'

app.config['SECRET_KEY'] = 'mi_secreto_super_seguro_123' # Cambia esto por algo más seguro

# Configuración de Flask-Mail (Gmail ej)
app.config['MAIL_SERVER'] = 'smtp.gmail.com'
app.config['MAIL_PORT'] = 587
app.config['MAIL_USE_TLS'] = True
app.config['MAIL_USERNAME'] = 'ing.oscar.inf@gmail.com'
app.config['MAIL_PASSWORD'] = 'jtie ksdy qoxm viqb'
app.config['MAIL_DEFAULT_SENDER'] = 'ing.oscar.inf@gmail.com'

mail = Mail(app)

def get_db_connection():
    # Si pusiste una ruta absoluta arriba (como en PythonAnywhere), la usará.
    # Si no, buscará el archivo en la misma carpeta que este script (modo local).
    import os
    if os.path.isabs(DB_PATH):
        db_path = DB_PATH
    else:
        basedir = os.path.abspath(os.path.dirname(__file__))
        db_path = os.path.join(basedir, DB_PATH)
        
    # check_same_thread=False es clave para que SQLite funcione bien en servidores WSGI como PythonAnywhere
    conn = sqlite3.connect(db_path, check_same_thread=False)
    conn.row_factory = sqlite3.Row 
    return conn

# --- CREAR LAS TABLAS E INSERTAR DATOS ---
def init_db():
    conn = get_db_connection()
    
    # 1. Crear tablas siguiendo exactamente tu estructura SQL
    conn.executescript('''
    CREATE TABLE IF NOT EXISTS usuario (
        id_usuario INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        codigo_recuperacion TEXT
    );
    
    CREATE TABLE IF NOT EXISTS categoria (
        ID_Categorias INTEGER PRIMARY KEY AUTOINCREMENT,
        Nombre TEXT UNIQUE, 
        Icono TEXT, 
        Color TEXT
    );

    CREATE TABLE IF NOT EXISTS gastos (
        ID_Gastos INTEGER PRIMARY KEY AUTOINCREMENT,
        Responsable TEXT, 
        Gasto DECIMAL(10,2), 
        Nota TEXT, 
        Fecha DATE,
        Categoria INTEGER NOT NULL,
        FOREIGN KEY (Categoria) REFERENCES categoria (ID_Categorias)
    );

    CREATE TABLE IF NOT EXISTS ingresos (
        ID_Ingreso INTEGER PRIMARY KEY AUTOINCREMENT,
        Ingresos DECIMAL(10,2), 
        Procedencia TEXT, 
        De_Quien TEXT, 
        Fecha DATE
    );

    CREATE TABLE IF NOT EXISTS parcelas (
        ID_Parcelas INTEGER PRIMARY KEY AUTOINCREMENT,
        Tipo TEXT, 
        Cantidad INTEGER, 
        Monto DECIMAL(10,2), 
        Responsable TEXT, 
        Nota TEXT, 
        Fecha DATE,
        parcelas_pagadas INTEGER NULL, 
        Fecha_inicio DATE NULL, 
        ultimo_pago DATE NULL, 
        estado VARCHAR(50) NULL DEFAULT 'Progreso'
    );

    CREATE TABLE IF NOT EXISTS Servicios (
        ID_GastoFijo INTEGER PRIMARY KEY AUTOINCREMENT,
        Nombre TEXT NOT NULL,
        Monto REAL NOT NULL,
        DiaCobro INTEGER,
        Categoria_ID INTEGER,
        Activo INTEGER DEFAULT 1,
        ultimo_pago DATE NULL
    );
    ''')

    # 2. Categorías exactas de tu archivo finanza.sql
    categorias = [
        (1, 'Comida', 'IoFastFoodOutline', '#e67e22'),
        (2, 'Transporte', 'IoCarOutline', '#3498db'),
        (3, 'Alquiler', 'IoHomeOutline', '#e74c3c'),
        (4, 'Servicios', 'IoWaterOutline', '#f1c40f'),
        (5, 'Salud', 'IoMedicalOutline', '#2ecc71'),
        (6, 'Ocio', 'IoGameControllerOutline', '#9b59b6'),
        (7, 'Otros', 'IoEllipsisHorizontal', '#95a5a6'),
        (8, 'Parcelas', 'IoPieChartOutline', '#A0A0FF'),
        (9, 'Prestamos', 'IoCashOutline', '#F1550F'),
        (10, 'Fiado', 'IoCalendarClearOutline', '#0b5FF6'),
        (11, 'Viajes', 'IoAirplaneOutline', '#BAFFb6'),
        (12, ' medicamento', None, '#94a3b8')
    ]

    # Insertar categorías evitando duplicados
    conn.executemany('''
        INSERT OR IGNORE INTO categoria (ID_Categorias, Nombre, Icono, Color) 
        VALUES (?, ?, ?, ?)
    ''', categorias)

    conn.commit()
    conn.close()
    print("Base de datos inicializada con éxito.")

@app.route('/test/test_crear_gasto')
def test_crear_gasto():
    conn = get_db_connection()
    # Insertamos un gasto de prueba hoy para la categoría 1 (Uber trabajo)
    fecha_hoy = datetime.now().strftime('%Y-%m-%d')
    
    conn.execute('''
        INSERT INTO gastos (Responsable, Categoria, Gasto, Nota, Fecha) 
        VALUES (?, ?, ?, ?, ?)
    ''', ('Hector', 1, 55.50, 'Gasto de prueba', fecha_hoy))
    
    # Insertamos otro para la categoría 3 (Mercado)
    conn.execute('''
        INSERT INTO gastos (Responsable, Categoria, Gasto, Nota, Fecha) 
        VALUES (?, ?, ?, ?, ?)
    ''', ('Oscar', 3, 120.00, 'Compra semanal', fecha_hoy))
    
    conn.commit()
    conn.close()
    return jsonify({"message": "Gastos de prueba creados exitosamente"})
# --- ENDPOINT: BALANCE TOTAL (CON MAGIA DE PARCELAS) ---
@app.route('/test/test_categorias')
def test_categorias():
    conn = get_db_connection()
    cursor = conn.execute('SELECT * FROM categoria')
    rows = cursor.fetchall()
    conn.close()
    return jsonify([dict(ix) for ix in rows])

@app.route('/api/balance', methods=['GET'])
def get_balance():
    # 1. CAPTURAR MES/AÑO SELECCIONADO (Con valores por defecto)
    mes_sel = request.args.get('mes', f"{datetime.now().month:02d}")
    anio_sel = request.args.get('anio', str(datetime.now().year))
    
    # 2. CALCULAR MES ANTERIOR PARA COMPARAR TENDENCIAS
    mes_int = int(mes_sel)
    anio_int = int(anio_sel)
    mes_ant = 12 if mes_int == 1 else mes_int - 1
    anio_ant = anio_int - 1 if mes_int == 1 else anio_int
    mes_ant_str = f"{mes_ant:02d}"
    anio_ant_str = str(anio_ant)

    conn = get_db_connection()

    # FUNCIÓN INTERNA PARA CALCULAR TOTALES Y DESGLOSE
    def calcular_totales(m, a):
        # Ingresos y Gastos de tablas principales (Manuales)
        res = conn.execute('''
            SELECT 
                (SELECT IFNULL(SUM(Ingresos), 0) FROM ingresos WHERE strftime('%m', Fecha) = ? AND strftime('%Y', Fecha) = ?) as tot_i,
                (SELECT IFNULL(SUM(Gasto), 0) FROM gastos WHERE strftime('%m', Fecha) = ? AND strftime('%Y', Fecha) = ?) as tot_g
        ''', (m, a, m, a)).fetchone()

        f_ref = datetime.strptime(f"{a}-{m}-01", '%Y-%m-%d')
        extra_i = 0
        extra_g = 0
        detalles_mes = [] # Lista para el desglose que va al Home.tsx

        # A. PROCESAR PARCELAS (Cuotas)
        # parcelas = conn.execute('SELECT * FROM parcelas').fetchall()
        # for p in parcelas:
        #     f_inicio = datetime.strptime(p['Fecha'], '%Y-%m-%d')
        #     # Diferencia de meses
        #     diff = (f_ref.year - f_inicio.year) * 12 + (f_ref.month - f_inicio.month)
            
        #     if 0 <= diff < p['Cantidad']:
        #         nombre_p = f"{p['Nota']} ({diff + 1}/{p['Cantidad']})"
        #         detalles_mes.append({
        #             "nombre": nombre_p,
        #             "monto": p['Monto'],
        #             "tipo": p['Tipo']
        #         })
        #         if p['Tipo'] == 'Gasto': 
        #             extra_g += p['Monto']
        #         else: 
        #             extra_i += p['Monto']

        # # B. PROCESAR SERVICIOS FIJOS (Solo si están activos)
        # servicios_db = conn.execute('SELECT * FROM Servicios WHERE Activo = 1').fetchall()
        # fijos_total = 0
        # for s in servicios_db:
        #     fijos_total += s['Monto']
        #     # Intentamos detectar el nombre de la columna para evitar el error sqlite3.OperationalError
        #     nombre_serv = s['Nombre'] if 'Nombre' in s.keys() else (s['Servicio'] if 'Servicio' in s.keys() else "Servicio Fijo")
        #     detalles_mes.append({
        #         "nombre": nombre_serv,
        #         "monto": s['Monto'],
        #         "tipo": "Gasto"
        #     })
        
        total_ingresos = (res['tot_i'] or 0) + extra_i
        total_gastos = (res['tot_g'] or 0) + extra_g 
        
        return total_ingresos, total_gastos, detalles_mes

    # 3. OBTENER DATOS DE MES ACTUAL Y ANTERIOR
    ing_actual, gas_actual, lista_detalles = calcular_totales(mes_sel, anio_sel)
    ing_anterior, gas_anterior, _ = calcular_totales(mes_ant_str, anio_ant_str)

    conn.close()

    # 4. FUNCIÓN DE PORCENTAJE (Con protección contra números gigantes)
    def porcentaje(act, ant):
        if ant is None or ant == 0:
            return 100.0 if act > 0 else 0.0
        
        res = round(((act - ant) / ant) * 100, 1)
        
        # Limitar a 100% para no romper la estética de las tarjetas
        if res > 100: return 100.0 
        if res < -100: return -100.0
        return res

    # 5. RETORNO DE JSON
    return jsonify({
        "ingresos": ing_actual,
        "ingresos_tendencia": porcentaje(ing_actual, ing_anterior),
        "gastos": gas_actual,
        "gastos_tendencia": porcentaje(gas_actual, gas_anterior),
        "capital_neto": ing_actual - gas_actual,
        "balance_tendencia": porcentaje(ing_actual - gas_actual, ing_anterior - gas_anterior),
        "parcelas_activas": lista_detalles # Enviamos la lista completa
    })



@app.route('/api/gastos/agregar', methods=['POST'])
def agregar_gasto():
    data = request.get_json()
    print(f"--- NUEVA PETICION --- Data recibida: {data}") # DEBUG
    
    monto_valor = data.get('monto')
    categoria_nombre = data.get('categoria')
    responsable_valor = data.get('quienGasto')
    fecha_valor = data.get('fecha')
    nota_valor = data.get('nota', '')

    try:
        conn = get_db_connection()
        
        # 1. BUSCAR O CREAR CATEGORIA
        cursor = conn.execute('SELECT ID_Categorias FROM categoria WHERE Nombre = ?', (categoria_nombre,))
        fila_cat = cursor.fetchone()

        if fila_cat:
            cat_id = fila_cat['ID_Categorias']
            print(f"ID Categoría encontrada: {cat_id}")
        else:
            cur_new = conn.execute('INSERT INTO categoria (Nombre, Color) VALUES (?, ?)', 
                                 (categoria_nombre, '#94a3b8'))
            cat_id = cur_new.lastrowid
            conn.commit()
            print(f"Nueva categoría creada con ID: {cat_id}")

        # 2. INSERTAR GASTO
        # Importante: Validar que los valores no sean None
        print(f"Insertando: Resp={responsable_valor}, Gasto={monto_valor}, Cat={cat_id}")
        
        sql = '''
            INSERT INTO gastos (Responsable, Gasto, Nota, Fecha, Categoria)
            VALUES (?, ?, ?, ?, ?)
        '''
        cursor_gasto = conn.execute(sql, (responsable_valor, monto_valor, nota_valor, fecha_valor, cat_id))
        
        # 3. VERIFICAR INSERCIÓN
        if cursor_gasto.rowcount == 0:
            print("ERROR: No se insertó ninguna fila en gastos")
            conn.rollback()
            return jsonify({"status": "error", "message": "No se pudo insertar"}), 500

        conn.commit()
        print(f"ÉXITO: Gasto guardado. ID: {cursor_gasto.lastrowid}")
        conn.close()
        return jsonify({"status": "success"}), 201

    except Exception as e:
        print(f"!!!! ERROR CRITICO !!!!: {str(e)}")
        return jsonify({"status": "error", "message": str(e)}), 500
# Ruta para que el selector funcione (Devuelve objetos Category)
@app.route('/api/categorias_lista', methods=['GET'])
def get_categorias_lista():
    conn = get_db_connection()
    cursor = conn.execute('SELECT ID_Categorias, Nombre, Color FROM categoria ORDER BY Nombre ASC')
    categorias = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return jsonify(categorias)




# --- RUTA: LISTAR GASTOS (Con ID y Categoría) ---
@app.route('/api/gastos/lista', methods=['GET'])
def listar_gastos():
    mes = request.args.get('mes')
    anio = request.args.get('anio')
    
    conn = get_db_connection()
    try:
        # Agregamos ID_Gastos para que el frontend pueda editar/eliminar
        query = '''
            SELECT g.ID_Gastos, g.Responsable as quienGasto, g.Gasto as monto, 
                   g.Fecha as fecha, g.Nota as nota, c.Nombre as categoria, c.Color as color
            FROM gastos g
            JOIN categoria c ON g.Categoria = c.ID_Categorias
            WHERE strftime('%m', g.Fecha) = ? AND strftime('%Y', g.Fecha) = ?
            ORDER BY g.Fecha DESC, g.ID_Gastos DESC
        '''
        rows = conn.execute(query, (mes, anio)).fetchall()
        return jsonify([dict(row) for row in rows])
    finally:
        conn.close()

# --- RUTA: ELIMINAR GASTO ---
@app.route('/api/gastos/eliminar/<int:id>', methods=['DELETE'])
def eliminar_gasto(id):
    conn = get_db_connection()
    try:
        cursor = conn.execute('DELETE FROM gastos WHERE ID_Gastos = ?', (id,))
        conn.commit()
        if cursor.rowcount == 0:
            return jsonify({"error": "No se encontró el gasto"}), 404
        return jsonify({"message": "Gasto eliminado"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        conn.close()

# --- RUTA: EDITAR GASTO ---
@app.route('/api/gastos/editar/<int:id>', methods=['PUT'])
def editar_gasto(id):
    data = request.json
    conn = get_db_connection()
    try:
        # Buscamos el ID de la categoría nueva por su nombre
        cat_row = conn.execute('SELECT ID_Categorias FROM categoria WHERE Nombre = ?', 
                               (data.get('categoria'),)).fetchone()
        
        if not cat_row:
            return jsonify({"error": "Categoría no válida"}), 400

        conn.execute('''
            UPDATE gastos 
            SET Responsable = ?, Gasto = ?, Nota = ?, Fecha = ?, Categoria = ?
            WHERE ID_Gastos = ?
        ''', (data['quienGasto'], float(data['monto']), data['nota'], 
              data['fecha'], cat_row['ID_Categorias'], id))
        
        conn.commit()
        return jsonify({"message": "Gasto actualizado"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        conn.close()




@app.route('/api/balance_detallado', methods=['GET'])
def get_balance_detallado():
    mes = f"{datetime.now().month:02d}"
    anio = str(datetime.now().year)
    conn = get_db_connection()
    
    # Esta consulta une el gasto con su categoría para traer Nombre, Icono y Color
    query = '''
        SELECT c.Nombre, c.Icono, c.Color, SUM(g.Gasto) as total 
        FROM gastos g
        JOIN categoria c ON g.Categoria = c.ID_Categorias
        WHERE strftime('%m', Fecha) = ? AND strftime('%Y', Fecha) = ?
        GROUP BY c.ID_Categorias
    '''
    rows = conn.execute(query, (mes, anio)).fetchall()
    
    # Formateamos la respuesta
    resultado = []
    for row in rows:
        resultado.append({ 
            "name": row['Nombre'],
            "icon": row['Icono'],
            "color": row['Color'], # Asegura el #
            "value": float(row['total'])
            });

    # Lógica extra para Parcelas (si no hay gastos directos pero sí cuotas este mes)
    # ... (aquí podrías sumar las parcelas a la lista si no aparecen en la consulta anterior)

    conn.close()
    return jsonify(resultado)

@app.route('/api/ingresos/tendencia', methods=['GET'])
def tendencia_ingresos():
    try:
        meses_nombres = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
        conn = get_db_connection()
        
        # Obtenemos los últimos 6 meses de ingresos
        query = '''
            SELECT strftime('%m', Fecha) as mes_num, SUM(Ingresos) as total
            FROM ingresos
            WHERE Fecha >= date('now', '-6 months')
            GROUP BY mes_num
            ORDER BY Fecha ASC
        '''
        cursor = conn.execute(query)
        rows = cursor.fetchall()
        
        # Formateamos para que React reciba { mes: "Ene", total: 1000 }
        datos_formateados = []
        for row in rows:
            idx = int(row['mes_num']) - 1
            datos_formateados.append({
                "mes": meses_nombres[idx],
                "total": float(row['total'])
            })
            
        conn.close()
        return jsonify(datos_formateados)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/resumen_anual', methods=['GET'])
def get_resumen_anual():
    meses_nombres = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
    
    # 1. Obtener mes y año base del selector (o usar hoy por defecto)
    mes_sel = int(request.args.get('mes', datetime.now().month))
    anio_sel = int(request.args.get('anio', datetime.now().year))
    
    # Creamos la fecha del primer día del mes seleccionado
    fecha_focal = datetime(anio_sel, mes_sel, 1)
    
    conn = get_db_connection()
    data_historica = []

    # 2. Generar datos para los últimos 12 meses
    for i in range(-11, 1):
        # Calculamos mes y año para CADA barra
        # Esta lógica resta meses correctamente incluso saltando de año
        fecha_barra = (fecha_focal + timedelta(days=i*31)).replace(day=1)
        m = f"{fecha_barra.month:02d}"
        a = str(fecha_barra.year)

        # CONSULTA DE INGRESOS para ese mes/año específico
        capital = conn.execute('''
            SELECT IFNULL(SUM(Ingresos), 0) FROM ingresos 
            WHERE strftime('%m', Fecha) = ? AND strftime('%Y', Fecha) = ?
        ''', (m, a)).fetchone()[0]

        # CONSULTA DE GASTOS para ese mes/año específico
        gastos_val = conn.execute('''
            SELECT IFNULL(SUM(Gasto), 0) FROM gastos 
            WHERE strftime('%m', Fecha) = ? AND strftime('%Y', Fecha) = ?
        ''', (m, a)).fetchone()[0]

        data_historica.append({
            "name": meses_nombres[fecha_barra.month - 1],
            "Gastos": float(gastos_val),
            "Capital": float(capital),
            "anio": a 
        })

    conn.close()
    return jsonify(data_historica)
@app.route('/api/insertar_ingreso', methods=['POST'])
def insertar_ingreso():
    data = request.json
    # Extraemos los datos del JSON que enviaremos
    cantidad = data.get('cantidad')
    procedencia = data.get('procedencia')
    de_quien = data.get('de_quien')
    fecha = datetime.now().strftime('%Y-%m-%d') # Fecha automática de hoy

    if not cantidad or not de_quien:
        return jsonify({"error": "Faltan datos obligatorios"}), 400

    try:
        conn = get_db_connection()
        conn.execute('''
            INSERT INTO ingresos (Ingresos, Procedencia, De_Quien, Fecha)
            VALUES (?, ?, ?, ?)
        ''', (cantidad, procedencia, de_quien, fecha))
        conn.commit()
        conn.close()
        return jsonify({"message": f"Ingreso de {de_quien} guardado correctamente"}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/test/test_setup_ingresos')
def test_setup_ingresos():
    ingresos_iniciales = [
        (30, 'prestamo', 'rafa', datetime.now().strftime('%Y-%m-%d')),
        (400, 'compra', 'migel', datetime.now().strftime('%Y-%m-%d'))
    ]
    
    conn = get_db_connection()
    conn.executemany('''
        INSERT INTO ingresos (Ingresos, Procedencia, De_Quien, Fecha)
        VALUES (?, ?, ?, ?)
    ''', ingresos_iniciales)
    conn.commit()
    conn.close()
    return jsonify({"message": "Ingresos de Oscar y Hector insertados correctamente"})


@app.route("/api/parcelas/pagar/<int:id>", methods=["POST", "OPTIONS"])
def pagar_parcela(id):
    if request.method == "OPTIONS":
        return "", 200
        
    conn = get_db_connection()
    try:
        row = conn.execute('SELECT * FROM parcelas WHERE ID_Parcelas = ?', (id,)).fetchone()
        if not row:
            return jsonify({"error": "Parcela no encontrada"}), 404
        
        parcela = dict(row)
        
        # --- Mapeo de tus columnas reales ---
        tipo = parcela.get("Tipo")          # 'ingreso' o 'gasto'
        monto = parcela.get("Monto")        # El valor numérico
        responsable = parcela.get("Responsable")
        nota = parcela.get("Nota") or "Sin descripción"
        pagadas_actual = parcela.get("parcelas_pagadas") or 0
        total_cuotas = parcela.get("Cantidad") or 1

        hoy = date.today().isoformat()

        # 🔹 1. REGISTRAR MOVIMIENTO SEGÚN TIPO
        if tipo == "gasto":
            cat = conn.execute("SELECT ID_Categorias FROM categoria WHERE Nombre = ?", ("Parcelas",)).fetchone()
            if not cat:
                # Si no existe la categoría, la creamos o damos error
                return jsonify({"error": "La categoría 'Parcelas' no existe en la tabla categoria"}), 400

            conn.execute('''
                INSERT INTO gastos (Responsable, Categoria, Gasto, Fecha, Nota)
                VALUES (?, ?, ?, ?, ?)
            ''', (responsable, cat["ID_Categorias"], float(monto), hoy, f"Cuota {pagadas_actual + 1}: {nota}"))

        elif tipo == "ingreso":
            conn.execute('''
                INSERT INTO ingresos (Ingresos, Procedencia, De_Quien, Fecha)
                VALUES (?, ?, ?, ?)
            ''', (float(monto), f"Parcela: {nota}", responsable, hoy))

        # 🔹 2. ACTUALIZAR LA PARCELA
        nueva_cantidad_pagada = pagadas_actual + 1
        
        # Lógica de estado automática
        nuevo_estado = "Finalizado" if nueva_cantidad_pagada >= total_cuotas else "Progreso"

        conn.execute('''
            UPDATE parcelas 
            SET parcelas_pagadas = ?, ultimo_pago = ?, estado = ?
            WHERE ID_Parcelas = ?
        ''', (nueva_cantidad_pagada, hoy, nuevo_estado, id))
        
        conn.commit()
        print(f"✅ Éxito: Movimiento registrado para {responsable}")
        return jsonify({"mensaje": "Pago procesado correctamente"}), 200

    except Exception as e:
        print(f"❌ ERROR: {str(e)}")
        return jsonify({"error": str(e)}), 500
    finally:
        conn.close()

# --- RUTA PARA AGREGAR PARCELA ---
@app.route('/api/parcelas/agregar', methods=['POST'])
def agregar_parcela():
    data = request.json
    conn = get_db_connection()
    try:
        # Usamos los nombres de tu tabla: Tipo, Cantidad, Monto, Responsable, Nota, Fecha
        conn.execute('''
            INSERT INTO parcelas (Tipo, Cantidad, Monto, Responsable, Nota, Fecha)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', (data['tipo'], data['numParcelas'], data['valor'], 
              data['quien'], data['nota'], data['fecha']))
        
        conn.commit()
        return jsonify({"message": "Parcela guardada"}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        conn.close()

# --- RUTA PARA LISTAR PARCELAS ---
@app.route('/api/parcelas/lista', methods=['GET'])
def listar_parcelas():
    conn = get_db_connection()
    try:
        # Renombramos con 'as' para que el Frontend reciba los nombres que ya usa
        query = '''
            SELECT ID_Parcelas as id, Tipo as tipo, Cantidad as numParcelas, 
                   Monto as valor, Responsable as quien, Nota as nota, Fecha as fecha, 
                   parcelas_pagadas, Fecha_inicio, ultimo_pago
            FROM parcelas 
            ORDER BY ID_Parcelas DESC
        '''
        rows = conn.execute(query).fetchall()
        return jsonify([dict(row) for row in rows])
    finally:
        conn.close()

@app.route('/api/parcelas', methods=['POST'])
def add_parcela():
    data = request.json
    conn = get_db_connection()
    conn.execute("INSERT INTO parcelas (Tipo, Cantidad, Monto, Responsable, Nota, Fecha) VALUES (?, ?, ?, ?, ?, ?)",
                 (data['tipo'], data['numParcelas'], data['valor'], data['quien'], data['nota'], datetime.now().strftime('%Y-%m-%d')))
    conn.commit()
    conn.close()
    return jsonify({"status": "ok"}), 201



# --- RUTA PARA AGREGAR INGRESO ---
@app.route('/api/ingresos/agregar', methods=['POST'])
def agregar_ingreso():
    data = request.json
    conn = get_db_connection()
    try:
        # Usamos los nombres exactos de tu tabla: Ingresos, Procedencia, De_Quien, Fecha
        conn.execute('''
            INSERT INTO ingresos (Ingresos, Procedencia, De_Quien, Fecha)
            VALUES (?, ?, ?, ?)
        ''', (float(data['cantidad']), data['procedencia'], data['socio'], data['fecha']))
        
        conn.commit()
        return jsonify({"message": "Ingreso guardado con éxito"}), 201
    except Exception as e:
        print(f"Error en DB: {e}")
        return jsonify({"error": str(e)}), 500
    finally:
        conn.close()

# --- RUTA PARA LISTAR INGRESOS ---
@app.route('/api/ingresos/lista', methods=['GET'])
def listar_ingresos():
    mes = request.args.get('mes')
    anio = request.args.get('anio')
    conn = get_db_connection()
    try:
        # AGREGAMOS ID_Ingreso a la consulta
        query = '''
            SELECT ID_Ingreso, Procedencia as procedencia, Ingresos as cantidad, 
                   De_Quien as socio, Fecha as fecha
            FROM ingresos
            WHERE strftime('%m', Fecha) = ? AND strftime('%Y', Fecha) = ?
            ORDER BY Fecha DESC, ID_Ingreso DESC
        '''
        rows = conn.execute(query, (mes, anio)).fetchall()
        return jsonify([dict(row) for row in rows])
    finally:
        conn.close()
# --- ELIMINAR INGRESO ---
# --- RUTA PARA ELIMINAR INGRESO ---
@app.route('/api/ingresos/eliminar/<int:id>', methods=['DELETE'])
def eliminar_ingreso(id):
    conn = get_db_connection()
    try:
        # Usamos el nombre exacto de tu PK: ID_Ingreso
        cursor = conn.execute('DELETE FROM ingresos WHERE ID_Ingreso = ?', (id,))
        conn.commit()     
        if cursor.rowcount == 0:
            return jsonify({"error": "No se encontró el registro"}), 404
            
        return jsonify({"message": "Ingreso eliminado correctamente"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        conn.close()

# --- RUTA PARA EDITAR INGRESO ---
@app.route('/api/ingresos/editar/<int:id>', methods=['PUT'])
def editar_ingreso(id):
    data = request.json
    conn = get_db_connection()
    try:
        conn.execute('''
            UPDATE ingresos 
            SET Ingresos = ?, Procedencia = ?, De_Quien = ?, Fecha = ?
            WHERE ID_Ingreso = ?
        ''', (float(data['cantidad']), data['procedencia'], data['socio'], data['fecha'], id))
        
        conn.commit()
        return jsonify({"message": "Ingreso actualizado con éxito"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        conn.close()








@app.route('/api/torta', methods=['GET'])
def get_torta():
    tipo = request.args.get('tipo', 'Balance')
    mes = request.args.get('mes', f"{datetime.now().month:02d}")
    anio = request.args.get('anio', str(datetime.now().year))
    
    conn = get_db_connection()
    datos_brutos = []

    try:
        if tipo == 'Balance':
            query = '''
                SELECT c.Nombre, SUM(g.Gasto) as total, c.Color
                FROM gastos g
                JOIN categoria c ON g.Categoria = c.ID_Categorias
                WHERE strftime('%m', g.Fecha) = ? AND strftime('%Y', g.Fecha) = ?
                GROUP BY c.ID_Categorias
            '''
            rows = conn.execute(query, (mes, anio)).fetchall()
            datos_brutos = [{"name": r['Nombre'], "value": float(r['total']), "color": r['Color']} for r in rows]
        else:
            # Lógica para Capital/Ingresos
            query_ing = '''
                SELECT Procedencia, SUM(Ingresos) as total 
                FROM ingresos 
                WHERE strftime('%m', Fecha) = ? AND strftime('%Y', Fecha) = ?
                GROUP BY Procedencia
            '''
            rows = conn.execute(query_ing, (mes, anio)).fetchall()
            datos_brutos = [{"name": r['Procedencia'], "value": float(r['total']), "color": "#2ecc71"} for r in rows]

        # --- LÓGICA DE AGRUPACIÓN "MENOR" ---
        total_suma = sum(d['value'] for d in datos_brutos)
        datos_procesados = []
        suma_menores = 0

        for item in datos_brutos:
            # Calculamos el porcentaje que representa este item
            porcentaje = (item['value'] / total_suma) if total_suma > 0 else 0
            
            if porcentaje < 0.09: # Si es menor al 3%
                suma_menores += item['value']
            else:
                datos_procesados.append(item)

        # Si hubo gastos pequeños, los agregamos como una sola categoría
        if suma_menores > 0:
            datos_procesados.append({
                "name": "Menor",
                "value": suma_menores,
                "color": "#95a5a6" # Un color grisáceo neutro
            })

        return jsonify(datos_procesados)

    finally:
        conn.close()

@app.route('/api/admin/reset/mi_21514577', methods=['GET'])
def reset_database():
    conn = get_db_connection()
    try:
        # 1. Limpiar solo las tablas de movimientos dinámicos
        # Nota: El orden importa si tienes claves foráneas activas
        conn.execute('DELETE FROM gastos')
        conn.execute('DELETE FROM ingresos')
        conn.execute('DELETE FROM parcelas')
        conn.execute('DELETE FROM Servicios')
        
        # 2. Reiniciar contadores de ID excepto para la tabla 'categoria'
        # Esto evita que los nuevos gastos empiecen con IDs gigantes
        conn.execute("DELETE FROM sqlite_sequence WHERE name NOT IN ('categoria', 'usuario')")
        
        conn.commit()
        return jsonify({
            "message": "Datos dinámicos eliminados. Categorías y usuarios conservados."
        }), 200
    except Exception as e:
        print(f"Error al resetear: {e}")
        return jsonify({"error": str(e)}), 500
    finally:
        conn.close()
# Gastos fijos
# --- LISTAR ---
@app.route('/api/gastos_fijos', methods=['GET'])
def listar_gastos_fijos():
    conn = get_db_connection()
    try:
        # Recuperar servicios activos
        servicios_rows = conn.execute('SELECT * FROM Servicios WHERE Activo = 1').fetchall()
        servicios = [dict(row) for row in servicios_rows]
        
        # Calcular Gasto Acumulado Histórico para cada uno
        for serv in servicios:
            nota_busqueda = f"Pago de servicio: {serv['Nombre']}"
            gasto_total = conn.execute(
                "SELECT IFNULL(SUM(Gasto), 0) as total FROM gastos WHERE Nota = ?", 
                (nota_busqueda,)
            ).fetchone()['total']
            
            serv['total_invertido'] = float(gasto_total)
            
        return jsonify(servicios)
    finally:
        conn.close()

# --- AGREGAR ---
@app.route('/api/gastos_fijos/agregar', methods=['POST'])
def agregar_gasto_fijo():
    data = request.json
    conn = get_db_connection()
    try:
        conn.execute('''
            INSERT INTO Servicios (Nombre, Monto, DiaCobro, Categoria_ID)
            VALUES (?, ?, ?, ?)
        ''', (data['Nombre'], data['Monto'], data['DiaCobro'], data.get('Categoria_ID', 7)))
        conn.commit()
        return jsonify({"message": "Gasto fijo guardado"}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        conn.close()

# --- ELIMINAR (Aquí es donde te dio el error) ---
@app.route('/api/gastos_fijos/eliminar/<int:id>', methods=['DELETE'])
def eliminar_gasto_fijo(id):
    conn = get_db_connection()
    try:
        # CAMBIO: gastos_fijos -> Servicios
        conn.execute('DELETE FROM Servicios WHERE ID_GastoFijo = ?', (id,))
        conn.commit()
        return jsonify({"message": "Eliminado"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        conn.close()

# --- EDITAR GASTO FIJO ---
@app.route('/api/gastos_fijos/editar/<int:id>', methods=['PUT'])
def editar_gasto_fijo(id):
    data = request.json
    conn = get_db_connection()
    try:
        conn.execute('''
            UPDATE Servicios 
            SET Nombre = ?, Monto = ?, DiaCobro = ?
            WHERE ID_GastoFijo = ?
        ''', (data['Nombre'], data['Monto'], data['DiaCobro'], id))
        conn.commit()
        return jsonify({"message": "Gasto fijo actualizado"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        conn.close()

@app.route("/api/servicios/pagar/<int:id>", methods=["POST", "OPTIONS"])
def pagar_servicio(id):
    if request.method == "OPTIONS": return "", 200
    
    conn = get_db_connection()
    try:
        # 1. Obtener datos del servicio
        servicio = conn.execute('SELECT * FROM Servicios WHERE ID_GastoFijo = ?', (id,)).fetchone()
        if not servicio:
            return jsonify({"error": "Servicio no encontrado"}), 404

        hoy = date.today().isoformat()

        # 2. Registrar en la tabla de GASTOS
        conn.execute('''
            INSERT INTO gastos (Responsable, Categoria, Gasto, Fecha, Nota)
            VALUES (?, ?, ?, ?, ?)
        ''', (
            "Sistema", # O el responsable que prefieras
            servicio["Categoria_ID"], 
            float(servicio["Monto"]), 
            hoy, 
            f"Pago de servicio: {servicio['Nombre']}"
        ))

        # 3. Actualizar la fecha del último pago en la tabla Servicios
        conn.execute('''
            UPDATE Servicios SET ultimo_pago = ? WHERE ID_GastoFijo = ?
        ''', (hoy, id))

        conn.commit()
        return jsonify({"mensaje": "Servicio pagado y registrado"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        conn.close()

# --- AUTH ROUTES ---

@app.route('/api/register', methods=["POST", "OPTIONS"])
def register():
    if request.method == "OPTIONS": return "", 200
    try:
        data = request.json
        nombre = data.get('nombre')
        email = data.get('email')
        password = data.get('password')

        if not all([nombre, email, password]):
            return jsonify({"error": "Faltan datos"}), 400

        # Encriptación segura
        hashed_pw = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

        conn = get_db_connection()
        # El cursor nos permite obtener más info del error
        cur = conn.cursor()
        
        try:
            cur.execute('INSERT INTO usuario (nombre, email, password) VALUES (?, ?, ?)', 
                        (nombre, email, hashed_pw))
            conn.commit()
            return jsonify({"message": "Usuario registrado con éxito"}), 201
        except sqlite3.IntegrityError as e:
            return jsonify({"error": f"El email {email} ya está registrado"}), 409
        except sqlite3.OperationalError as e:
            # Esto detectará si falta la columna 'email' en la tabla
            return jsonify({"error": f"Error de base de datos: {str(e)}"}), 500
        finally:
            conn.close()

    except Exception as e:
        # Esto captura errores de servidor (como problemas con bcrypt)
        return jsonify({"error": f"Error interno: {str(e)}"}), 500
@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    email = data.get('email')
    password = data.get('password')
    print(email)
    print(password) 
    conn = get_db_connection()
    user = conn.execute('SELECT * FROM usuario WHERE email = ?', (email,)).fetchone()
    conn.close()

    if user and bcrypt.checkpw(password.encode('utf-8'), user['password'].encode('utf-8')):
        token = jwt.encode({
            'user_id': user['id_usuario'],
            'nombre': user['nombre'],
            'exp': datetime.utcnow() + timedelta(hours=24)
        }, app.config['SECRET_KEY'], algorithm='HS256')
        
        return jsonify({"token": token, "nombre": user['nombre']}), 200
    
    return jsonify({"error": "Credenciales inválidas"}), 401

@app.route('/api/recover-password', methods=['POST'])
def recover_password():
    data = request.json
    email = data.get('email')

    conn = get_db_connection()
    user = conn.execute('SELECT * FROM usuario WHERE email = ?', (email,)).fetchone()
    
    if not user:
        conn.close()
        return jsonify({"error": "Email no encontrado"}), 404

    code = ''.join(random.choices(string.digits, k=6))
    conn.execute('UPDATE usuario SET codigo_recuperacion = ? WHERE email = ?', (code, email))
    conn.commit()
    conn.close()

    try:
        msg = Message("Código de Recuperación - Finanza App",
                      recipients=[email],
                      body=f"Tu código de recuperación es: {code}")
        mail.send(msg)
        return jsonify({"message": "Código enviado al correo"}), 200
    except Exception as e:
        print(f"Error enviando mail: {e}")
        # En desarrollo, devolvemos el código para testear si falla el mail
        return jsonify({"message": "Error enviando mail, pero código generado", "debug_code": code}), 200

@app.route('/api/reset-password', methods=['POST'])
def reset_password():
    data = request.json
    email = data.get('email')
    code = data.get('code')
    new_password = data.get('password')

    conn = get_db_connection()
    user = conn.execute('SELECT * FROM usuario WHERE email = ? AND codigo_recuperacion = ?', 
                        (email, code)).fetchone()
    
    if not user:
        conn.close()
        return jsonify({"error": "Código o email inválido"}), 400

    hashed_pw = bcrypt.hashpw(new_password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    conn.execute('UPDATE usuario SET password = ?, codigo_recuperacion = NULL WHERE email = ?', 
                 (hashed_pw, email))
    conn.commit()
    conn.close()

    return jsonify({"message": "Contraseña actualizada"}), 200


@app.route('/')
def hola():
    return {"mensaje": "¡API funcionando correctamente!"}

if __name__ == '__main__':
    init_db()
    # No pongas host ni port aquí si vas a PythonAnywhere, 
    # pero déjalo así para que te siga funcionando en casa mientras tanto.
    app.run(host='0.0.0.0', port=5000)