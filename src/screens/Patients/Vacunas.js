import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import Loading from "../Loading";
import { toast } from "react-hot-toast";
import { usePatient } from "../../customHooks/queries/usePatient";
import Modal from "../../components/Modals/Modal";
import { getAllVacunas } from "../../redux/features/vacunasSlice";
import {
  getRegistrosVacunasByPersonId,
  createRegistroVacuna,
} from "../../redux/features/registroVacunasSlice";
import RegistroVacunaModal from "./RegistroVacunaModal";

const vaccineCalendarConfig = [
  { vaccineName: "Hepatitis B", "2m": "HB", "4m": "HB", "11m": "HB" },
  {
    vaccineName: "Difteria, tétanos y tosferina",
    embarazadas: "Tdpa",
    "2m": "DTPa",
    "4m": "DTPa",
    "11m": "DTPa",
    "6y": "DTPa/Tdpa",
    "10y": "Tdpa",
    "12y": "Tdpa",
  },
  {
    vaccineName: "Poliomielitis",
    "2m": "VPI",
    "4m": "VPI",
    "11m": "VPI",
    "6y": "VPI",
  },
  {
    vaccineName: "Haemophilus influenzae tipo b",
    "2m": "Hib",
    "4m": "Hib",
    "11m": "Hib",
  },
  {
    vaccineName: "Neumococo",
    "2m": "VNC",
    "4m": "VNC",
    "6m": "(VNC)",
    "11m": "VNC",
  },
  { vaccineName: "Rotavirus", "2m": "RV", "4m": "RV", "6m": "(RV)" },
  {
    vaccineName: "Meningococo B",
    "2m": "MenB",
    "4m": "MenB",
    "12m": "MenB",
    "15m": "MenB",
    "12y": "MenB",
  },
  {
    vaccineName: "Meningococos ACWY",
    "4m": "Men ACWY",
    "12m": "Men ACWY",
    "12y": "Men ACWY",
    "14y": "Men ACWY",
    "1518y": "Men ACWY",
  },
  {
    vaccineName: "Gripe",
    embarazadas: "Gripe",
    "6m": "Gripe",
    "11m": "Gripe",
    "12m": "Gripe",
    "15m": "Gripe",
    "2y": "Gripe",
    "4y": "Gripe",
  },
  { vaccineName: "SARS-CoV-2", embarazadas: "SARS-CoV-2" },
  {
    vaccineName: "Sarampión, rubeola y parotiditis",
    "12m": "SRP",
    "2y": "SRP-Var",
  },
  { vaccineName: "Varicela", "15m": "Var", "2y": "SRPV" },
  {
    vaccineName: "Virus del papiloma humano",
    "10y": "VPH",
    "12y": "VPH",
  },
  {
    vaccineName: "Virus respiratorio sincitial",
    embarazadas: "VRS",
    "0m": "AcVRS",
    "2m": "AcVRS",
    "4m": "AcVRS",
    "6m": "AcVRS",
    "11m": "AcVRS",
  },
];

const Vacunas = () => {
  const { id: patientId } = useParams();
  const dispatch = useDispatch();
  const { id } = useParams();
  const [openVacunaModal, setOpenVacunaModal] = useState(false);

  const {
    data: tiposVacunas, // Lista completa de vacunas disponibles en el sistema (por ID, nombre, etc.)
    isLoading: isLoadingTipos,
    error: errorTipos,
  } = useSelector((state) => state.vacunas);

  const {
    data: registrosVacunas, // Registros YA APLICADOS para el paciente actual
    isLoading: isLoadingRegistros,
    error: errorRegistros,
  } = useSelector((state) => state.registroVacunas);

  const { data: patient, isLoading: isLoadingPatient } = usePatient(id);

  const patientStatsData = {
    age: patient.data?.persona?.fecha_nacimiento, // Fecha de nacimiento del paciente
    gender: patient.data?.persona?.sexo, // Género del paciente
  };

  // Mapa para verificar rápidamente si una vacuna+abreviatura+dosis ya está aplicada al paciente
  // Key: `${vacunaId_from_backend}-${abreviatura_from_config}-${dosis_number}` (si la dosis importa)
  const [patientVaccineStatusMap, setPatientVaccineStatusMap] = useState({});

  // Mapear nombres de vacuna (de config) a sus IDs (de backend) para usar en acciones de Redux
  const [vaccineNameToIdMap, setVaccineNameToIdMap] = useState({});

  useEffect(() => {
    console.log("Tipos de vacunas:", tiposVacunas);
    console.log(patientStatsData);
  }, [tiposVacunas]);

  useEffect(() => {
    console.log("Registros de vacunas:", registrosVacunas);
  }, [registrosVacunas, patientId, tiposVacunas]);

  useEffect(() => {
    if (patientId) {
      dispatch(getRegistrosVacunasByPersonId(patientId));
    }
    dispatch(getAllVacunas());
  }, [dispatch, patientId]);

  const handleCellClick = async (
    vacunaBackendId,
    abreviatura,
    dosis,
    grupoEdadTexto,
    colKey
  ) => {
    if (!patientId) {
      toast.error("Debe seleccionar un paciente para registrar vacunas.");
      return;
    }
    if (!vacunaBackendId) {
      toast.error(
        "No se encontró el ID de la vacuna. Verifique la configuración."
      );
      return;
    }

    // La clave para nuestro mapa de estado de aplicación
    // Aquí, usamos una combinación de ID de la vacuna del backend y la abreviatura,
    // asumiendo que la abreviatura implica una "dosis" o momento de aplicación.
    // Si la vacuna tiene múltiples dosis en la misma "celda" de calendario (ej. "DTPa/Tdpa"),
    // necesitarás una lógica más sofisticada para manejar qué "dosis" se registró.
    // Por simplicidad, asumimos una dosis_numero de 1 para cada click.
    const dosisNumeroDefault = 1; // Podrías complicar esto si las abreviaturas implican dosis
    const key = `${vacunaBackendId}-${dosisNumeroDefault}`; // Usamos solo el ID de vacuna y una dosis por defecto

    const isApplied = patientVaccineStatusMap[key]?.applied;

    if (isApplied) {
      toast(
        `"${abreviatura}" (Dosis ${dosisNumeroDefault}) ya registrada para ${grupoEdadTexto} en ${patientVaccineStatusMap[key].fecha}.`,
        {
          icon: "ℹ️",
        }
      );
      // Opcional: Implementar un modal para ver detalles o preguntar si desea eliminar
      // const registroIdToDelete = patientVaccineStatusMap[key].registroId;
      // if (window.confirm("¿Deseas eliminar este registro de vacuna?")) {
      //   try {
      //     await dispatch(deleteRegistroVacuna(registroIdToDelete)).unwrap();
      //     toast.success("Registro eliminado.");
      //     dispatch(getRegistrosVacunasByPersonId(patientId)); // Recargar
      //   } catch (error) {
      //     toast.error(`Error al eliminar: ${error.message}`);
      //   }
      // }
    } else {
      if (
        window.confirm(
          `¿Registrar "${abreviatura}" (Dosis ${dosisNumeroDefault}) para ${grupoEdadTexto} hoy?`
        )
      ) {
        const newRegistro = {
          id_persons: patientId,
          id_vacuna: vacunaBackendId,
          fecha_aplicacion: new Date().toISOString().split("T")[0],
          dosis_numero: dosisNumeroDefault, // Por simplicidad, siempre dosis 1
          lote: "N/A",
          responsable_vacuna: "Médico de Turno",
          observacion: `Aplicación de ${abreviatura} según calendario para ${grupoEdadTexto}.`,
        };

        try {
          await dispatch(createRegistroVacuna(newRegistro)).unwrap();
          toast.success(`Vacuna "${abreviatura}" registrada con éxito.`);
          dispatch(getRegistrosVacunasByPersonId(patientId)); // Refrescar el estado para que la celda se marque
        } catch (error) {
          console.error("Error al registrar vacuna:", error);
          toast.error(
            `Error al registrar vacuna: ${
              error.message || JSON.stringify(error)
            }`
          );
        }
      }
    }
  };

  // Definición de las columnas de la tabla (estructura visual)
  const columns = [
    {
      label: "VACUNA O ANTICUERPO MONOCLONAL",
      key: "vacunaHeader",
      type: "header",
    },
    {
      label: "Embarazadas",
      key: "embarazadasGroup",
      type: "group",
      subColumns: [{ label: "Embarazadas", key: "embarazadas" }],
    },
    {
      label: "Niños (edad en meses)",
      key: "ninosMesesGroup",
      type: "group",
      subColumns: [
        { label: "0", key: "0m" },
        { label: "2", key: "2m" },
        { label: "4", key: "4m" },
        { label: "6", key: "6m" },
        { label: "11", key: "11m" },
        { label: "12", key: "12m" },
        { label: "15", key: "15m" },
      ],
    },
    {
      label: "Niños y adolescentes (edad en años)",
      key: "ninosAdolescentesAnosGroup",
      type: "group",
      subColumns: [
        { label: "2", key: "2y" },
        { label: "4", key: "4y" },
        { label: "6", key: "6y" },
        { label: "10", key: "10y" },
        { label: "12", key: "12y" },
        { label: "14", key: "14y" },
        { label: "15-18", key: "1518y" },
      ],
    },
  ];

  if (isLoadingTipos || isLoadingRegistros) {
    return <Loading />;
  }

  if (errorTipos || errorRegistros) {
    return (
      <div className="text-red-500 p-4">
        Error al cargar datos:{" "}
        {errorTipos?.message || errorRegistros?.message || "Error desconocido"}
      </div>
    );
  }

  return (
    <>
      {openVacunaModal && (
        <Modal
          isOpen={openVacunaModal}
          closeModal={() => {
            setOpenVacunaModal(false);
          }}
          title=""
          width={"max-w-4xl"}
        >
          <RegistroVacunaModal />
        </Modal>
      )}

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 border border-gray-300">
          <thead className="bg-gray-100">
            <tr>
              {columns.map((col, colIndex) => (
                <th
                  key={col.key}
                  colSpan={col.type === "group" ? col.subColumns.length : 1}
                  className={`px-3 py-1 text-center text-xs font-medium text-gray-700 uppercase tracking-wider ${
                    col.type === "group" ? "border-b border-gray-300" : ""
                  } ${colIndex > 0 ? "border-l border-gray-300" : ""}`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
            <tr>
              {columns.map((col) => {
                if (col.type === "header") {
                  return (
                    <th key={`${col.key}-empty`} className="px-3 py-1"></th>
                  );
                }
                return col.subColumns.map((subCol) => (
                  <th
                    key={subCol.key}
                    className="px-3 py-1 text-center text-xs font-medium text-gray-600 uppercase tracking-wider border-l border-gray-300"
                  >
                    {subCol.label}
                  </th>
                ));
              })}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {vaccineCalendarConfig.map((configEntry, rowIndex) => {
              const vacunaBackendId =
                vaccineNameToIdMap[configEntry.vaccineName];

              return (
                <tr key={configEntry.vaccineName || rowIndex}>
                  <td className="px-3 py-2 whitespace-nowrap text-xs font-medium text-gray-900 border-r border-gray-300">
                    {" "}
                    {configEntry.vaccineName}
                  </td>
                  {columns.map((col) => {
                    if (col.type === "group") {
                      return col.subColumns.map((subCol) => {
                        const abbreviation = configEntry[subCol.key];
                        const dosisNumero = 1;
                        const cellKey = `${vacunaBackendId}-${dosisNumero}`;
                        const isApplied =
                          patientVaccineStatusMap[cellKey]?.applied;
                        const appliedDate =
                          patientVaccineStatusMap[cellKey]?.fecha;
                        const displayAbbreviation =
                          abbreviation && abbreviation.includes("/")
                            ? abbreviation.split("/")[0]
                            : abbreviation;

                        return (
                          <td
                            key={`${configEntry.vaccineName}-${subCol.key}`}
                            className="px-1 py-0.5 whitespace-nowrap text-center border-l border-gray-300"
                          >
                            {abbreviation ? (
                              <button
                                onClick={() => {
                                  setOpenVacunaModal(true);
                                }}
                                className={`
                                  flex items-center justify-center  rounded-md transition duration-200 ease-in-out p-2 a p-1 
                                  ${
                                    isApplied
                                      ? "bg-black-500 hover:bg-green-600 text-white"
                                      : "bg-yellow-200 hover:bg-gray-300 text-gray-800"
                                  }
                                  w-full   mx-auto text-xs font-semibold  h-8 , m-0.5 
                                `}
                                title={
                                  isApplied
                                    ? `Aplicada el ${appliedDate}`
                                    : `Marcar "${abbreviation}" como aplicada`
                                }
                                disabled={!vacunaBackendId}
                              >
                                {isApplied
                                  ? `✅ ${displayAbbreviation}`
                                  : abbreviation}
                              </button>
                            ) : (
                              <div className="w-full h-6 m-0.5 mx-auto flex items-center justify-center text-gray-400 text-xs">
                                {" "}
                              </div>
                            )}
                          </td>
                        );
                      });
                    }
                    return null;
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
};

export default Vacunas;
