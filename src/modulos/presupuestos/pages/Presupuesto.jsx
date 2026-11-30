import React, { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Form, Accordion, Table, Badge, Button, Spinner } from 'react-bootstrap';
import { FaCalendarAlt, FaChartPie, FaEdit, FaPlus } from 'react-icons/fa';
import { listarPresupuesto } from '../services/presupuestoAPI';
import { listarCategorias } from '../../categorias/services/categoriaAPI'; // Respaldo directo de tu módulo Categorías
import { convertirARS } from '../../../utils/formatos';
import ModalTransac from '../../transacciones/components/ModalTransac';
import FormPresupuesto from '../components/FormPresupuesto';

const Presupuesto = () => {
  const [aniosDisponibles, setAniosDisponibles] = useState([]);
  const [anioSeleccionado, setAnioSeleccionado] = useState(new Date().getFullYear());
  const [presupuestos, setPresupuestos] = useState([]);
  const [categoriasActivas, setCategoriasActivas] = useState([]);
  const [cargando, setCargando] = useState(false);

  // Estados de la Modal
  const [showModal, setShowModal] = useState(false);
  const [modoModal, setModoModal] = useState('crear');
  const [tituloModal, setTituloModal] = useState('');
  const [presupuestoSeleccionado, setPresupuestoSeleccionado] = useState(null);

  const traerDatos = async () => {
    try {
      setCargando(true);
      const resultado = await listarPresupuesto(anioSeleccionado);
      setPresupuestos(resultado.reporteAnual || []);
      setAniosDisponibles(resultado.aniosDisponibles || []);

      if (resultado.categoriasActivas?.length > 0) {
        setCategoriasActivas(resultado.categoriasActivas);
      } else {
        // Si el back no devolvió categorías, las traemos directo desde tu API de categorías
        const cats = await listarCategorias();
        setCategoriasActivas(cats.filter(c => c.activo !== false));
      }
    } catch (error) {
      console.error("Algo salió mal al cargar presupuestos", error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    traerDatos();
  }, [anioSeleccionado]);

  const abrirModal = (modo, titulo, presObj = null) => {
    setModoModal(modo);
    setTituloModal(titulo);
    setPresupuestoSeleccionado(presObj);
    setShowModal(true);
  };

  const cerrarModal = () => {
    setShowModal(false);
    setPresupuestoSeleccionado(null);
  };

  return (
    <Container fluid className="p-4 bg-light min-vh-100">
      {/* --- HEADER --- */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="text-secondary mb-0">Presupuestos Anuales</h2>
        <Button 
          variant="primary" 
          className="d-flex align-items-center shadow-sm"
          onClick={() => abrirModal('crear', 'Nuevo Presupuesto')}
        >
          <FaPlus className="me-2" /> Nuevo
        </Button>
      </div>

      {/* --- FILTROS POR AÑO --- */}
      <Card className="my-4 shadow-sm border-0">
        <Card.Body className="d-flex align-items-center gap-3">
          <FaCalendarAlt className="text-primary fs-4" />
          <Form.Group className="mb-0" style={{ minWidth: '200px' }}>
            <Form.Select 
              className="border-0 bg-light shadow-none fw-bold"
              style={{ cursor: 'pointer' }}
              value={anioSeleccionado}
              onChange={(e) => setAnioSeleccionado(Number(e.target.value))}
            >
              {aniosDisponibles.map((anio) => (
                <option key={anio} value={anio}>
                  Año {anio}
                </option>
              ))}
            </Form.Select>
          </Form.Group>
        </Card.Body>
      </Card>

      {/* --- LISTADO DE ACORDEONES (SOLO LOS CREADOS EN BD) --- */}
      <Row>
        <Col xs={12}>
          {cargando ? (
            <div className="d-flex flex-column justify-content-center align-items-center my-5 w-100">
              <Spinner animation="border" variant="primary" className="mt-5 mb-3" />
              <p>Cargando...</p>
            </div>
          ) : presupuestos.length > 0 ? (
            <Accordion defaultActiveKey="0" className="shadow-sm">
              {presupuestos.map((presObj, index) => (
                <Accordion.Item eventKey={index.toString()} key={presObj._id} className="border-0 border-bottom">
                  
                  <Accordion.Header>
                    <div className="d-flex align-items-center gap-2 fw-bold text-dark fs-5">
                      <FaChartPie className="text-secondary" />
                      #Presupuesto {presObj.mes}/{presObj.anio}
                    </div>
                  </Accordion.Header>
                  
                  <Accordion.Body className="p-0">
                    <div className="bg-dark text-white px-4 py-2 d-flex justify-content-between align-items-center">
                      <span className="small text-light">
                        Detalle proyectado vs. movimientos completados
                      </span>
                      <Button 
                        variant="outline-light" 
                        size="sm" 
                        className="d-flex align-items-center gap-1"
                        onClick={() => abrirModal('editar', `Editar Presupuesto ${presObj.mes}/${presObj.anio}`, presObj)}
                      >
                        <FaEdit /> Editar
                      </Button>
                    </div>

                    <Table hover responsive className="align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th className="px-4 py-3">Categoría</th>
                          <th className="py-3 text-end">Proyectado</th>
                          <th className="py-3 text-end">Real</th>
                          <th className="py-3 px-4 text-end">Dif</th>
                        </tr>
                      </thead>
                      <tbody>
                        {presObj.categorias.length > 0 ? (
                          presObj.categorias.map((cat) => (
                            <tr key={cat.categoriaId}>
                              <td className="px-4 py-3 fw-bold text-muted">
                                {cat.nombre}
                              </td>
                              <td className="text-end">{convertirARS(cat.proyectado)}</td>
                              <td className="text-end">{convertirARS(cat.real)}</td>
                              <td className={cat.dif > 0 ? "px-4 text-end text-success fw-bold" : "px-4 text-end text-danger fw-bold"} >
                                {convertirARS(cat.dif)}
                                {/* <Badge 
                                  bg={cat.dif > 0 ? "success" : cat.dif < 0 ? "danger" : "secondary"} 
                                  className="rounded-pill px-3 py-2 fs-6"
                                >
                                </Badge> */}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={4} className="text-center py-4 text-muted">
                              Sin categorías proyectadas ni movimientos completados en este mes.
                            </td>
                          </tr>
                        )}
                      </tbody>
                      <tfoot className="table-light">
                        <tr>
                          <td className="px-4 py-3 fw-bold text-uppercase">Totales</td>
                          <td className="text-end fw-bold">{convertirARS(presObj.totales.proyectado)}</td>
                          <td className="text-end fw-bold">{convertirARS(presObj.totales.real)}</td>
                          <td className="px-4 text-end fw-bold">
                            <Badge 
                              bg={presObj.totales.dif > 0 ? "success" : presObj.totales.dif < 0 ? "danger" : "secondary"} 
                              className="rounded-pill px-3 py-2 fs-6"
                            >
                              {convertirARS(presObj.totales.dif)}
                            </Badge>
                          </td>
                        </tr>
                      </tfoot>
                    </Table>
                  </Accordion.Body>

                </Accordion.Item>
              ))}
            </Accordion>
          ) : (
            <Card className="shadow-sm border-0 text-center py-5">
              <Card.Body>
                <h5 className="text-muted mb-2">No tenés presupuestos creados para el año {anioSeleccionado}</h5>
                <p className="text-muted small mb-0">
                  Hacé clic en el botón <strong>"+ Nuevo"</strong> arriba a la derecha para crear tu primer presupuesto mensual.
                </p>
              </Card.Body>
            </Card>
          )}
        </Col>
      </Row>

      {/* --- MODAL COMPARTIDA --- */}
      <ModalTransac 
        show={showModal} 
        handleClose={cerrarModal} 
        titulo={tituloModal}
      >
        <FormPresupuesto 
          modo={modoModal}
          presupuestoSeleccionado={presupuestoSeleccionado}
          categoriasActivas={categoriasActivas}
          anioActualFiltro={anioSeleccionado}
          cerrarModal={cerrarModal}
          recargarDatos={traerDatos}
          onCambiarAnioCreado={(nuevoAnio) => setAnioSeleccionado(nuevoAnio)}
        />
      </ModalTransac>
    </Container>
  );
};

export default Presupuesto;