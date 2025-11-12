import { transactionData } from "../Datas";
import { PaymentTable, Transactiontable } from "../Tables";
import { useNavigate } from "react-router-dom";

function PaymentsUsed({ doctor, data }) {
  const navigate = useNavigate();
  // onClick event handler
  const handleEventClick = (id) => {
    navigate(`/payments/preview/${id}`);
  };
  return (
    <div className="w-full">
      <h1 className="text-sm font-medium mb-6">Pagos</h1>
      <div className="w-full overflow-x-scroll">
        <Transactiontable
          data={data}
          uniquePatient={true}
          functions={{
            preview: handleEventClick,
          }}
        />
      </div>
    </div>
  );
}

export default PaymentsUsed;
