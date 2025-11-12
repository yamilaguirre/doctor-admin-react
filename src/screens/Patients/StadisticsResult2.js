import { BsGraphUp } from "react-icons/bs";
import { Button } from "../../components/Form";
import { useEffect, useState, useMemo } from "react";
import Modal from "../../components/Modals/Modal";
import { ChartPediatrics } from "../../components/Charts";
import { useParams } from "react-router-dom";
import { Pediatrics } from "../../components/Datas";

// Helper para convertir valores de forma segura y aplicar multiplicador
const getNumericValue = (value, multiplier = 1) => {
  const num = parseFloat(value);
  return isNaN(num) ? 0 : num * multiplier;
};

const BASE_CHART_OPTIONS = {
  names: [], // Estos se definirán por cada tipo de gráfico
  options: {
    chart: {
      height: 400,
      type: "line",
      zoom: {
        enabled: false,
      },
      toolbar: {
        show: false,
      },
    },
    colors: ["#fad7a0", "#f9e79f", "#abebc6", "#aed6f1", "#e6b0aa", "#000"],
    dataLabels: {
      enabled: false,
    },
    stroke: {
      curve: "smooth",
      width: 3,
    },
    title: {
      text: "Gráfica de Crecimiento",
      align: "left",
    },
    grid: {
      borderColor: "#e7e7e7",
      row: {
        colors: ["#f3f3f3", "transparent"],
        opacity: 0.5,
      },
    },
    markers: {
      size: [0, 0, 0, 0, 0, 1], // El último '1' es para el punto del paciente
      colors: ["#fad7a0", "#f9e79f", "#abebc6", "#aed6f1", "#e6b0aa", "#000"],
    },
    xaxis: {
      title: {
        text: "Eje X",
      },
      labels: {
        showDuplicates: false,
      },
      type: "numeric",
      min: 0,
      max: 30,
    },
    yaxis: {
      title: {
        text: "Eje Y",
      },
      min: 0,
      max: 10,
    },
    tooltip: {
      enabled: true, // Tooltip activado
      shared: true,
      followCursor: true,
      // CUSTOM FORMATTER AQUI
      custom: function ({ series, seriesIndex, dataPointIndex, w }) {
        // Por defecto, si no hay data o es el punto del paciente (última serie),
        // muestra solo los valores X, Y
        const xValue = w.globals.seriesX[seriesIndex][dataPointIndex];
        const yValue = series[seriesIndex][dataPointIndex];
        let categoryName = "Paciente"; // Por defecto para la última serie (tu paciente)

        if (seriesIndex < w.globals.seriesNames.length - 1) {
          // Si no es la última serie (el paciente)
          categoryName = w.globals.seriesNames[seriesIndex];
        }

        // Determinar las unidades según el contexto del gráfico
        let xUnit = "",
          yUnit = "";
        const chartTitle = w.config.title.text;

        if (chartTitle.includes("Peso/Altura")) {
          xUnit = "cm";
          yUnit = "kg";
        } else if (chartTitle.includes("Peso (kg)/Edad")) {
          xUnit = "meses";
          yUnit = "kg";
        } else if (chartTitle.includes("Altura (cm)/Edad")) {
          xUnit = "meses";
          yUnit = "cm";
        } else if (chartTitle.includes("Circunferencia cabeza")) {
          xUnit = "meses";
          yUnit = "cm";
        }

        // Formato para los valores
        const formattedX =
          xValue !== undefined && xValue !== null ? xValue.toFixed(1) : "N/A";
        const formattedY =
          yValue !== undefined && yValue !== null ? yValue.toFixed(1) : "N/A";

        return (
          '<div class="apexcharts-tooltip-box" style="padding: 5px 10px;">' +
          "<div><strong>Categoría:</strong> " +
          categoryName +
          "</div>" +
          "<div><strong>X:</strong> " +
          formattedX +
          " " +
          xUnit +
          "</div>" +
          "<div><strong>Y:</strong> " +
          formattedY +
          " " +
          yUnit +
          "</div>" +
          "</div>"
        );
      },
    },
    legend: {
      position: "top",
      horizontalAlign: "right",
      floating: false,
      offsetY: -25,
      offsetX: -5,
    },
    annotations: {
      points: [
        {
          x: 0,
          y: 0,
          label: {
            text: "El paciente",
            style: {
              color: "#000",
            },
          },
        },
      ],
    },
  },
};

const StadisticsResults = ({ options_datas }) => {
  const [openModal, setOpenModal] = useState(false);
  const [chartType, setChartType] = useState(null);
  const [modalTitle, setModalTitle] = useState("");

  const [dataShow, setDataShow] = useState(null);
  const [chartOptions, setChartOptions] = useState(BASE_CHART_OPTIONS);

  const patientAgeInWeeks = useMemo(() => {
    if (!options_datas?.age) return 0;
    const birthDate = new Date(options_datas.age);
    // Verificar si la fecha de nacimiento es válida
    if (isNaN(birthDate.getTime())) {
      console.error("Fecha de nacimiento inválida:", options_datas.age);
      return 0;
    }
    const diffTime = Math.abs(new Date() - birthDate);
    return Math.floor(diffTime / (1000 * 60 * 60 * 24 * 7));
  }, [options_datas?.age]);

  const patientAgeInMonths = useMemo(() => {
    if (!options_datas?.age) return 0;
    const birthDate = new Date(options_datas.age);
    // Verificar si la fecha de nacimiento es válida
    if (isNaN(birthDate.getTime())) {
      console.error("Fecha de nacimiento inválida:", options_datas.age);
      return 0;
    }
    const today = new Date();
    // Cálculo más preciso para meses, considerando años y meses
    return (
      today.getMonth() -
      birthDate.getMonth() +
      12 * (today.getFullYear() - birthDate.getFullYear())
    );
  }, [options_datas?.age]);

  // ---
  // Bloque useEffect con la estructura switch
  // ---
  useEffect(() => {
    if (!chartType || !options_datas) {
      setDataShow(null);
      setChartOptions(BASE_CHART_OPTIONS);
      return;
    }

    const newOptions = JSON.parse(JSON.stringify(BASE_CHART_OPTIONS));
    let patientX = 0;
    let patientY = 0;
    const gender = options_datas.gender;

    switch (chartType) {
      case "HeightWeight":
        setModalTitle("Peso/Altura");
        newOptions.names = [
          "Sobre peso",
          "Peso Alto",
          "Ideal",
          "Bajo peso",
          "Desnutricion",
        ];
        newOptions.options.xaxis.title.text = "Altura (cm)";
        newOptions.options.yaxis.title.text = "Peso (kg)";
        patientY = getNumericValue(options_datas?.peso);

        if (gender === "Masculino") {
          if (patientAgeInWeeks <= 104) {
            newOptions.options.title.text = "Peso/Altura de 0 a 2 años (Niños)";
            setDataShow(Pediatrics.WeightLengthBoys02);
            patientX = getNumericValue(options_datas?.altura, 100);
            newOptions.options.xaxis.min = 45; // Ajustado a un rango más realista para cm
            newOptions.options.xaxis.max = 100;
            newOptions.options.yaxis.min = 0;
            newOptions.options.yaxis.max = 20;
          } else {
            newOptions.options.title.text = "Peso/Altura de 2 a 5 años (Niños)";
            setDataShow(Pediatrics.WeightLengthBoys25);
            patientX = getNumericValue(options_datas?.altura, 100);
            newOptions.options.xaxis.min = 70; // Ajustado a un rango más realista para cm
            newOptions.options.xaxis.max = 120; // Reconfirmar este max con tus datos
            newOptions.options.yaxis.min = 5;
            newOptions.options.yaxis.max = 35;
          }
        } else {
          // Femenino
          if (patientAgeInWeeks <= 104) {
            newOptions.options.title.text = "Peso/Altura de 0 a 2 años (Niñas)";
            setDataShow(Pediatrics.WeightLengthGirls02);
            patientX = getNumericValue(options_datas?.altura, 100);
            newOptions.options.xaxis.min = 45; // Ajustado a un rango más realista para cm
            newOptions.options.xaxis.max = 100;
            newOptions.options.yaxis.min = 0;
            newOptions.options.yaxis.max = 20;
          } else {
            newOptions.options.title.text = "Peso/Altura de 2 a 5 años (Niñas)";
            setDataShow(Pediatrics.WeightLengthGirls25);
            patientX = getNumericValue(options_datas?.altura, 100);
            newOptions.options.xaxis.min = 70; // Ajustado a un rango más realista para cm
            newOptions.options.xaxis.max = 120; // Reconfirmar este max con tus datos
            newOptions.options.yaxis.min = 5;
            newOptions.options.yaxis.max = 35;
          }
        }
        delete newOptions.options.xaxis.tickAmount; // Asegurarse de que no esté definido si no es necesario
        break;

      case "WeightAge":
        setModalTitle("Peso/Edad");
        setDataShow(
          gender === "Masculino"
            ? Pediatrics.WeightMountBoys
            : Pediatrics.WeightMountGirls
        );
        newOptions.options.title.text = "Peso (kg)/Edad (en meses)";
        newOptions.names = [
          "Sobre peso",
          "Peso Alto",
          "Ideal",
          "Bajo peso",
          "Desnutricion",
        ];
        newOptions.options.xaxis.title.text = "Edad (en meses)";
        newOptions.options.yaxis.title.text = "Peso (kg)";
        patientX = patientAgeInMonths;
        patientY = getNumericValue(options_datas?.peso);
        newOptions.options.xaxis.min = 0;
        newOptions.options.xaxis.max = 60;
        newOptions.options.yaxis.min = 0;
        newOptions.options.yaxis.max = 30;
        delete newOptions.options.xaxis.tickAmount;
        break;

      case "HeightAge":
        setModalTitle("Altura/Edad");
        setDataShow(
          gender === "Masculino"
            ? Pediatrics.LengthMountBoys
            : Pediatrics.LengthMountGirls
        );
        newOptions.options.title.text = "Altura (cm)/Edad (en meses)";
        newOptions.names = [
          "Muy alto",
          "Alto",
          "Promedio",
          "Pequeño",
          "Enanismo",
        ];
        newOptions.options.xaxis.title.text = "Edad (en meses)";
        newOptions.options.yaxis.title.text = "Altura (Cm)";
        patientX = patientAgeInMonths;
        patientY = getNumericValue(options_datas?.altura, 100); // Asumiendo altura en metros a cm
        newOptions.options.xaxis.min = 0;
        newOptions.options.xaxis.max = 60;
        newOptions.options.yaxis.min = 40;
        newOptions.options.yaxis.max = 130;
        delete newOptions.options.xaxis.tickAmount;
        break;

      case "HeadCircunference":
        setModalTitle("Circunferencia de cabeza/Edad");
        setDataShow(
          gender === "Masculino"
            ? Pediatrics.HeadCircunferenceBoys
            : Pediatrics.HeadCircunferenceGirls
        );
        newOptions.options.title.text =
          "Circunferencia cabeza (cm)/Edad (en meses)";
        newOptions.names = [
          "Macrocefalia",
          "Grande",
          "Promedio",
          "Pequeña",
          "Microcefalia",
        ];
        newOptions.options.xaxis.title.text = "Edad (en meses)";
        newOptions.options.yaxis.title.text = "Cabeza (Cm)";
        patientX = patientAgeInMonths;
        patientY = getNumericValue(options_datas?.circunferencia); // Asumiendo circunferencia en cm
        newOptions.options.xaxis.min = 0;
        newOptions.options.xaxis.max = 60;
        newOptions.options.yaxis.min = 25;
        newOptions.options.yaxis.max = 60;
        delete newOptions.options.xaxis.tickAmount;
        break;

      default:
        setModalTitle("");
        setDataShow(null);
        setChartOptions(BASE_CHART_OPTIONS);
        return;
    }

    // Actualizar las coordenadas del punto del paciente después de todas las configuraciones
    newOptions.options.annotations.points[0].x = patientX;
    newOptions.options.annotations.points[0].y = patientY;

    // Establecer las opciones de la gráfica en el estado
    setChartOptions(newOptions);
  }, [chartType, options_datas, patientAgeInMonths, patientAgeInWeeks]);

  const handleOpenChart = (type, title) => {
    setChartType(type);
    setOpenModal(true);
  };

  const handleCloseModal = () => {
    setOpenModal(false);
    setChartType(null);
    setModalTitle("");
  };

  return (
    <div className="grid grid-cols-1 items-around justify-between gap-5">
      {openModal && (
        <Modal
          closeModal={handleCloseModal}
          isOpen={openModal}
          title={`Comparación de ${modalTitle}`}
        >
          {dataShow && chartOptions && (
            <ChartPediatrics datas={dataShow} options={chartOptions} />
          )}
        </Modal>
      )}

      {/* Botones */}
      <div className="grid grid-cols-5">
        <div className="col-span-4 flex justify-start items-center">
          <p className="text-sm font-semibold">Peso/Altura</p>
        </div>
        <div className="col-span-1 w-10 h-10 flex justify-center items-center">
          <Button
            Icon={BsGraphUp}
            onClick={() => handleOpenChart("HeightWeight", "Peso/Altura")}
          />
        </div>
      </div>

      <div className="grid grid-cols-5">
        <div className="col-span-4 flex justify-start items-center">
          <p className="text-sm font-semibold">Peso/Edad</p>
        </div>
        <div className="col-span-1 w-10 h-10 flex justify-center items-center">
          <Button
            Icon={BsGraphUp}
            onClick={() => handleOpenChart("WeightAge", "Peso/Edad")}
          />
        </div>
      </div>

      <div className="grid grid-cols-5">
        <div className="col-span-4 flex justify-start items-center">
          <p className="text-sm font-semibold">Altura/Edad</p>
        </div>
        <div className="col-span-1 w-10 h-10 flex justify-center items-center">
          <Button
            Icon={BsGraphUp}
            onClick={() => handleOpenChart("HeightAge", "Altura/Edad")}
          />
        </div>
      </div>

      <div className="grid grid-cols-5">
        <div className="col-span-4 flex justify-start items-center">
          <p className="text-sm font-semibold">Circunferencia de cabeza/Edad</p>
        </div>
        <div className="col-span-1 w-10 h-10 flex justify-center items-center">
          <Button
            Icon={BsGraphUp}
            onClick={() =>
              handleOpenChart(
                "HeadCircunference",
                "Circunferencia de cabeza/Edad"
              )
            }
          />
        </div>
      </div>
    </div>
  );
};

export default StadisticsResults;
