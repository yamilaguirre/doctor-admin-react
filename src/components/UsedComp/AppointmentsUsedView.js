import { useEffect, useState } from "react";
import { appointmentsData } from "../Datas";
import AddAppointmentModal from "../Modals/AddApointmentModal";
import { AppointmentTable } from "../Tables";
import PatientMedicineServiceModal from "../Modals/PatientMedicineServiceModal";
import AddEditServiceModal from "../Modals/AddEditServiceModal";
import MedicalRecodModal from "../Modals/MedicalRecodModal";
import Modal from "../Modals/Modal";
import MedicalRecord from "../../screens/Patients/MedicalRecord";
import NewMedicalRecode from "../../screens/Patients/NewMedicalRecode";
import { useDispatch, useSelector } from "react-redux";
import {
  getAllCitas,
  getCitas,
  getCitasStatus,
} from "../../redux/features/citasSlice";

function AppointmentsUsedView({ doctor }) {
  const [open, setOpen] = useState(false);
  const [attention, setAttention] = useState(false);
  const [data, setData] = useState({});
  const [cita, setCita] = useState(null);

  const dispatch = useDispatch();
  const citas = useSelector(getAllCitas);
  const citasStatus = useSelector(getCitasStatus);

  useEffect(() => {
    //TODO Tengo que crear una nueva funcion en el controller para obtener solamente citas de un determinado paciente
    dispatch(getCitas());
  }, []);
  const handleEventClick = (event) => {
    setData(event);
    setOpen(!open);
  };

  const handleAtention = (id) => {
    setCita(citas.find((item) => item.id === id));
    setAttention(!attention);
  };
  // handle modal close
  const handleClose = () => {
    setOpen(!open);
    setData({});
  };
  return (
    <div className="w-full">
      {open && (
        <AddAppointmentModal
          datas={data}
          isOpen={open}
          closeModal={() => {
            handleClose();
          }}
        />
      )}
      {attention && (
        <Modal
          title={`Atención tipo ${cita.tipo_evento}`}
          isOpen={attention}
          closeModal={() => {
            setAttention();
          }}
        >
          <NewMedicalRecode cita={cita} />
        </Modal>
      )}

      <div className="w-full">
        <AppointmentTable
          data={citas}
          doctor={doctor}
          view={true}
          functions={{
            preview: handleEventClick,
            attention: handleAtention,
          }}
        />
      </div>
    </div>
  );
}

export default AppointmentsUsedView;
