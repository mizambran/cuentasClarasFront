import React, { useEffect, useState } from 'react';
import { Form, Button, Table, InputGroup, Badge, Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { FaSave, FaEraser, FaArrowLeft, FaPlus, FaTrash } from 'react-icons/fa';
import Swal from 'sweetalert2';
import { guardarPresupuesto } from '../services/presupuestoAPI';

const FormPresupuesto = ({ 
  modo, // 'crear' o 'editar'
  presupuestoSeleccionado, // Objeto del presupuesto si estamos editando
  categoriasActivas, // Lista de categorías activas traídas del back
  anioActualFiltro,
  cerrarModal, 
  recargarDatos,
  onCambiarAnioCreado
}) => {
  const { register, handleSubmit, setValue, watch } = useForm({
    defaultValues: {
      mes: "01",
      anio: anioActualFiltro || new Date().getFullYear(),
      categoriaAgregar: "",
      montoAgregar: ""
    }
  });

  const [guardando, setGuardando] = useState(false);
  // Estado local con las filas de categorías que el usuario va agregando al presupuesto
  const [itemsCargados, setItemsCargados] = useState([]);

  const mesesLista = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];

  const formatearInputMoneda = (valor) => {
    if (!valor && valor !== 0) return "";
    let limpio = valor.toString().replace(/[^0-9,]/g, "");
    const partes = limpio.split(",");
    if (partes.length > 2) {
      limpio = partes[0] + "," + partes.slice(1).join("");
    }
    let entero = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    if (partes.length > 1) {
      return `${entero},${partes[1].slice(0, 2)}`;
    }
    return entero;
  };

  const desformatearANumero = (valorFormateado) => {
    if (!valorFormateado) return 0;
    const sinPuntos = valorFormateado.toString().replace(/\./g, "");
    const conPuntoDecimal = sinPuntos.replace(",", ".");
    return parseFloat(conPuntoDecimal) || 0;
  };

  // Precargamos datos si estamos en modo 'editar'
  useEffect(() => {
    if (modo === 'editar' && presupuestoSeleccionado) {
      setValue('mes', presupuestoSeleccionado.mes);
      setValue('anio', presupuestoSeleccionado.anio);
      
      const filasIniciales = presupuestoSeleccionado.categorias.map(cat => ({
        categoriaId: cat.categoriaId,
        nombre: cat.nombre,
        tipo: cat.tipo,
        montoTexto: formatearInputMoneda(cat.proyectado.toString().replace(".", ","))
      }));
      setItemsCargados(filasIniciales);
    } else {
      setValue('mes', String(new Date().getMonth() + 1).padStart(2, '0'));
      setValue('anio', anioActualFiltro || new Date().getFullYear());
      setItemsCargados([]);
    }
  }, [modo, presupuestoSeleccionado, anioActualFiltro, setValue]);

  // Filtramos las categorías que todavía NO fueron agregadas a la tabla para no duplicarlas
  const categoriasDisponiblesSelect = categoriasActivas.filter(
    cat => !itemsCargados.some(item => item.categoriaId.toString() === cat._id.toString())
  );

  // Función para agregar una categoría + importe a la tabla del formulario
  const handleAgregarFila = () => {
    const idCat = watch('categoriaAgregar');
    const montoTxt = watch('montoAgregar');

    if (!idCat) {
      Swal.fire("Atención", "Seleccioná una categoría primero", "warning");
      return;
    }

    const catObj = categoriasActivas.find(c => c._id.toString() === idCat.toString());
    if (!catObj) return;

    const nuevaFila = {
      categoriaId: catObj._id,
      nombre: catObj.nombre,
      tipo: catObj.tipo,
      montoTexto: montoTxt || "0"
    };

    setItemsCargados([...itemsCargados, nuevaFila]);
    setValue('categoriaAgregar', "");
    setValue('montoAgregar', "");
  };

  // Actualizar el monto de una fila ya agregada (con formato en vivo)
  const handleCambiarMontoFila = (categoriaId, nuevoValor) => {
    const formateado = formatearInputMoneda(nuevoValor);
    setItemsCargados(prev =>
      prev.map(item =>
        item.categoriaId === categoriaId ? { ...item, montoTexto: formateado } : item
      )
    );
  };

  // Quitar una categoría de la lista antes de guardar
  const handleQuitarFila = (categoriaId) => {
    setItemsCargados(prev => prev.filter(item => item.categoriaId !== categoriaId));
  };

  // Botón Borrar: Pone todos los importes cargados en $0
  const handleLimpiarTodo = () => {
    setItemsCargados(prev => prev.map(item => ({ ...item, montoTexto: "0" })));
  };

  const onSubmit = async (data) => {
    if (itemsCargados.length === 0) {
      Swal.fire("Atención", "Agregá al menos una categoría con su monto proyectado", "warning");
      return;
    }

    try {
      setGuardando(true);
      const itemsParaBackend = itemsCargados.map(item => ({
        categoria: item.categoriaId,
        proyectado: desformatearANumero(item.montoTexto)
      }));

      await guardarPresupuesto({
        _id: modo === 'editar' ? presupuestoSeleccionado._id : null,
        anio: Number(data.anio),
        mes: data.mes,
        items: itemsParaBackend
      });

      Swal.fire("¡Guardado!", `Presupuesto ${data.mes}/${data.anio} guardado con éxito.`, "success");
      
      if (Number(data.anio) !== anioActualFiltro && onCambiarAnioCreado) {
        onCambiarAnioCreado(Number(data.anio));
      } else {
        await recargarDatos();
      }
      cerrarModal();
    } catch (error) {
      Swal.fire("Error", error.message || "No se pudo guardar el presupuesto", "error");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Form onSubmit={handleSubmit(onSubmit)}>
      {/* --- PERÍODO Y BOTÓN BORRAR --- */}
      <div className="mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2 pb-2 border-bottom">
        <div className="d-flex align-items-center gap-2">
          <Form.Label className="fw-bold mb-0">Período:</Form.Label>
          <Form.Select 
            size="sm" 
            disabled={modo === 'editar'}
            style={{ width: '85px' }}
            {...register('mes')}
          >
            {mesesLista.map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </Form.Select>
          <span>/</span>
          <Form.Control
            type="number"
            size="sm"
            disabled={modo === 'editar'}
            style={{ width: '95px' }}
            {...register('anio')}
          />
        </div>

        {itemsCargados.length > 0 && (
          <Button 
            type="button" 
            variant="outline-danger" 
            size="sm" 
            onClick={handleLimpiarTodo}
            className="d-flex align-items-center"
          >
            <FaEraser className="me-1" /> Borrar (Todo a $0)
          </Button>
        )}
      </div>

      {/* --- SELECTOR PARA AGREGAR CATEGORÍA E IMPORTE --- */}
      <div className="bg-light p-3 rounded mb-3 border">
        <Row className="g-2 align-items-end">
          <Col xs={12} md={6}>
            <Form.Label className="small fw-bold mb-1">Categoría</Form.Label>
            <Form.Select size="sm" {...register('categoriaAgregar')}>
              <option value="">Seleccionar categoría...</option>
              {categoriasDisponiblesSelect.map(cat => (
                <option key={cat._id} value={cat._id}>
                  {cat.nombre} ({cat.tipo})
                </option>
              ))}
            </Form.Select>
          </Col>

          <Col xs={8} md={4}>
            <Form.Label className="small fw-bold mb-1">Proyectado</Form.Label>
            <InputGroup size="sm">
              <InputGroup.Text>$</InputGroup.Text>
              <Form.Control
                type="text"
                inputMode="decimal"
                placeholder="0"
                className="text-end fw-bold"
                {...register('montoAgregar', {
                  onChange: (e) => {
                    setValue('montoAgregar', formatearInputMoneda(e.target.value));
                  }
                })}
              />
            </InputGroup>
          </Col>

          <Col xs={4} md={2}>
            <Button 
              type="button" 
              variant="success" 
              size="sm" 
              className="w-100 d-flex align-items-center justify-content-center"
              onClick={handleAgregarFila}
            >
              <FaPlus className="me-1" /> Agregar
            </Button>
          </Col>
        </Row>
      </div>

      {/* --- TABLA DE CATEGORÍAS AGREGADAS AL PRESUPUESTO --- */}
      <div style={{ maxHeight: '45vh', overflowY: 'auto' }} className="border rounded mb-4">
        <Table hover className="align-middle mb-0">
          <thead className="table-light sticky-top">
            <tr>
              <th>Categoría</th>
              <th style={{ width: '180px' }}>Monto Proyectado</th>
              <th style={{ width: '50px' }} className="text-center">Quitar</th>
            </tr>
          </thead>
          <tbody>
            {itemsCargados.length > 0 ? (
              itemsCargados.map((item) => (
                <tr key={item.categoriaId}>
                  <td>
                    <div className="fw-bold text-dark">{item.nombre}</div>
                    <Badge bg={item.tipo === 'Ingreso' ? 'success' : 'secondary'} className="small">
                      {item.tipo}
                    </Badge>
                  </td>
                  <td>
                    <InputGroup size="sm">
                      <InputGroup.Text>$</InputGroup.Text>
                      <Form.Control
                        type="text"
                        inputMode="decimal"
                        className="text-end fw-bold"
                        value={item.montoTexto}
                        onChange={(e) => handleCambiarMontoFila(item.categoriaId, e.target.value)}
                      />
                    </InputGroup>
                  </td>
                  <td className="text-center">
                    <Button 
                      type="button" 
                      variant="link" 
                      className="text-danger p-0"
                      onClick={() => handleQuitarFila(item.categoriaId)}
                    >
                      <FaTrash />
                    </Button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={3} className="text-center py-4 text-muted small">
                  Seleccioná una categoría arriba y hacé clic en "+ Agregar" para armar tu presupuesto.
                </td>
              </tr>
            )}
          </tbody>
        </Table>
      </div>

      {/* --- BOTONES DE ACCIÓN --- */}
      <div className="d-flex justify-content-end gap-2 border-top pt-3">
        <Button variant="secondary" onClick={cerrarModal} disabled={guardando} className="d-flex align-items-center">
          <FaArrowLeft className="me-2" /> Volver
        </Button>
        <Button variant="primary" type="submit" disabled={guardando} className="d-flex align-items-center">
          <FaSave className="me-2" /> {guardando ? "Guardando..." : "Guardar"}
        </Button>
      </div>
    </Form>
  );
};

export default FormPresupuesto;