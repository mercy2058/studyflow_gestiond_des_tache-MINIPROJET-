import { useEffect, useState } from "react";
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  addTask,
  deleteTaskById,
  getTasks,
  initDatabase,
  setCompleted,
  Task,
  updateTask,
} from "../database/db";

type Filter = "Toutes" | "En cours" | "Terminées";

function validDate(value: string): boolean {
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return false;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);

  return (
    date.getDate() === day &&
    date.getMonth() === month - 1 &&
    date.getFullYear() === year
  );
}

export default function HomeScreen() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [priority, setPriority] = useState("Moyenne");
  const [filter, setFilter] = useState<Filter>("Toutes");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [dbStatus, setDbStatus] = useState("Connexion à SQLite...");

  async function loadTasks() {
    try {
      const saved = await getTasks();
      setTasks(saved);
      setDbStatus(`SQLite connecté · ${saved.length} tâche(s) en base`);
    } catch (e) {
      console.log("Erreur chargement:", e);
      setDbStatus("Erreur SQLite");
    }
  }

  useEffect(() => {
    (async () => {
      try {
        await initDatabase();
        await loadTasks();
      } catch (e) {
        console.log("Erreur base de données:", e);
        setDbStatus("Erreur SQLite");
      }
    })();
  }, []);

  const completed = tasks.filter((task) => task.completed).length;
  const progress =
    tasks.length === 0 ? 0 : Math.round((completed / tasks.length) * 100);

  const filteredTasks = tasks.filter((task) => {
    if (filter === "En cours") return !task.completed;
    if (filter === "Terminées") return task.completed;
    return true;
  });

  function resetForm() {
    setTitle("");
    setDate("");
    setPriority("Moyenne");
    setEditingId(null);
    setError("");
  }

  async function saveTask() {
    if (!title.trim()) {
      setError("Veuillez saisir le titre de la tâche.");
      return;
    }

    if (!validDate(date.trim())) {
      setError("Date invalide. Utilisez JJ/MM/AAAA, par exemple 25/10/2026.");
      return;
    }

    try {
      if (editingId !== null) {
        await updateTask(editingId, title.trim(), date.trim(), priority);
      } else {
        await addTask(title.trim(), date.trim(), priority);
      }
      await loadTasks();
      resetForm();
    } catch (e) {
      setError("Erreur lors de l'enregistrement.");
      console.log(e);
    }
  }

  function editTask(task: Task) {
    setTitle(task.title);
    setDate(task.date);
    setPriority(task.priority);
    setEditingId(task.id);
    setError("");
  }

  async function deleteTask(id: number) {
    await deleteTaskById(id);
    if (editingId === id) resetForm();
    await loadTasks();
  }

  async function toggleTask(id: number) {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    await setCompleted(id, !task.completed);
    await loadTasks();
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.logo}>StudyFlow</Text>
        <Text style={styles.subtitle}>
          Organise tes études, une tâche à la fois.
        </Text>
        <Text style={styles.dbStatus}>● {dbStatus}</Text>

        <View style={styles.progressCard}>
          <Text style={styles.progressTitle}>Ma progression</Text>
          <Text style={styles.percent}>{progress}%</Text>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${progress}%` }]} />
          </View>
          <Text style={styles.summary}>
            {completed} terminée(s) sur {tasks.length} tâche(s)
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.heading}>
            {editingId !== null ? "Modifier la tâche" : "Nouvelle tâche"}
          </Text>

          <Text style={styles.label}>Titre</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Ex. Réviser les bases de données"
          />

          <Text style={styles.label}>Date limite (JJ/MM/AAAA)</Text>
          <TextInput
            style={styles.input}
            value={date}
            onChangeText={setDate}
            placeholder="25/10/2026"
            maxLength={10}
          />

          <Text style={styles.label}>Priorité</Text>
          <View style={styles.row}>
            {["Basse", "Moyenne", "Haute"].map((item) => (
              <Pressable
                key={item}
                onPress={() => setPriority(item)}
                style={[
                  styles.priorityButton,
                  priority === item && styles.selected,
                ]}
              >
                <Text
                  style={[
                    styles.priorityText,
                    priority === item && styles.selectedText,
                  ]}
                >
                  {item}
                </Text>
              </Pressable>
            ))}
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable style={styles.mainButton} onPress={saveTask}>
            <Text style={styles.mainButtonText}>
              {editingId !== null ? "Enregistrer" : "+ Ajouter la tâche"}
            </Text>
          </Pressable>

          {editingId !== null && (
            <Pressable style={styles.cancelButton} onPress={resetForm}>
              <Text style={styles.cancelText}>Annuler</Text>
            </Pressable>
          )}
        </View>

        <Text style={styles.heading}>Mes tâches</Text>

        <View style={styles.row}>
          {(["Toutes", "En cours", "Terminées"] as Filter[]).map((item) => (
            <Pressable
              key={item}
              onPress={() => setFilter(item)}
              style={[
                styles.filterButton,
                filter === item && styles.filterSelected,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === item && styles.filterTextSelected,
                ]}
              >
                {item}
              </Text>
            </Pressable>
          ))}
        </View>

        {filteredTasks.length === 0 ? (
          <Text style={styles.empty}>Aucune tâche à afficher.</Text>
        ) : (
          filteredTasks.map((task) => (
            <View key={task.id} style={styles.taskCard}>
              <View style={styles.taskHeader}>
                <Pressable
                  onPress={() => toggleTask(task.id)}
                  style={[styles.check, task.completed && styles.checked]}
                >
                  <Text style={styles.checkText}>
                    {task.completed ? "✓" : ""}
                  </Text>
                </Pressable>

                <View style={styles.taskInfo}>
                  <Text
                    style={[
                      styles.taskTitle,
                      task.completed && styles.strike,
                    ]}
                  >
                    {task.title}
                  </Text>
                  <Text style={styles.taskDetails}>
                    Échéance : {task.date}
                  </Text>
                  <Text style={styles.taskDetails}>
                    Priorité : {task.priority}
                  </Text>
                </View>
              </View>

              <View style={styles.row}>
                <Pressable
                  style={styles.smallButton}
                  onPress={() => editTask(task)}
                >
                  <Text style={styles.smallButtonText}>Modifier</Text>
                </Pressable>

                <Pressable
                  style={styles.smallButton}
                  onPress={() => toggleTask(task.id)}
                >
                  <Text style={styles.smallButtonText}>
                    {task.completed ? "Réouvrir" : "Terminer"}
                  </Text>
                </Pressable>

                <Pressable
                  style={styles.deleteButton}
                  onPress={() => deleteTask(task.id)}
                >
                  <Text style={styles.deleteText}>Supprimer</Text>
                </Pressable>
              </View>
            </View>
          ))
        )}

        <Text style={styles.footer}>StudyFlow · Organise ta réussite.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F5F3FF",
  },
  container: {
    width: "100%",
    maxWidth: 700,
    alignSelf: "center",
    padding: 20,
    paddingBottom: 40,
  },
  logo: {
    color: "#6246EA",
    fontSize: 32,
    fontWeight: "800",
    marginTop: 16,
  },
  subtitle: {
    color: "#77718D",
    marginTop: 5,
    marginBottom: 10,
  },
  dbStatus: {
    color: "#208B61",
    fontWeight: "700",
    fontSize: 12,
    marginBottom: 14,
  },
  progressCard: {
    backgroundColor: "#6246EA",
    borderRadius: 18,
    padding: 20,
    marginBottom: 18,
  },
  progressTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "700",
  },
  percent: {
    color: "#FFFFFF",
    fontSize: 34,
    fontWeight: "800",
    marginVertical: 8,
  },
  track: {
    height: 8,
    borderRadius: 8,
    backgroundColor: "#A99AF7",
    overflow: "hidden",
  },
  fill: {
    height: 8,
    backgroundColor: "#FFFFFF",
  },
  summary: {
    color: "#FFFFFF",
    marginTop: 10,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 18,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "#E6E1F2",
  },
  heading: {
    fontSize: 20,
    fontWeight: "800",
    color: "#211B3D",
    marginBottom: 14,
    marginTop: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#40385A",
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: "#DCD6ED",
    borderRadius: 10,
    padding: 12,
    backgroundColor: "#FCFBFF",
    color: "#211B3D",
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
    marginBottom: 10,
  },
  priorityButton: {
    flex: 1,
    minWidth: 75,
    borderWidth: 1,
    borderColor: "#DCD6ED",
    borderRadius: 9,
    padding: 10,
    alignItems: "center",
  },
  selected: {
    backgroundColor: "#6246EA",
    borderColor: "#6246EA",
  },
  priorityText: {
    color: "#625B78",
    fontWeight: "600",
  },
  selectedText: {
    color: "#FFFFFF",
  },
  error: {
    color: "#D62848",
    marginVertical: 10,
    fontSize: 13,
  },
  mainButton: {
    backgroundColor: "#6246EA",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 14,
  },
  mainButtonText: {
    color: "#FFFFFF",
    fontWeight: "800",
  },
  cancelButton: {
    alignItems: "center",
    padding: 12,
  },
  cancelText: {
    color: "#625B78",
  },
  filterButton: {
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 9,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E6E1F2",
  },
  filterSelected: {
    backgroundColor: "#211B3D",
    borderColor: "#211B3D",
  },
  filterText: {
    color: "#625B78",
    fontSize: 12,
    fontWeight: "700",
  },
  filterTextSelected: {
    color: "#FFFFFF",
  },
  empty: {
    color: "#77718D",
    textAlign: "center",
    padding: 24,
  },
  taskCard: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E6E1F2",
    borderRadius: 15,
    padding: 15,
    marginTop: 12,
  },
  taskHeader: {
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start",
  },
  check: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: "#DCD6ED",
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  checked: {
    backgroundColor: "#208B61",
    borderColor: "#208B61",
  },
  checkText: {
    color: "#FFFFFF",
    fontWeight: "800",
  },
  taskInfo: {
    flex: 1,
  },
  taskTitle: {
    color: "#211B3D",
    fontWeight: "800",
    fontSize: 16,
  },
  strike: {
    textDecorationLine: "line-through",
    color: "#77718D",
  },
  taskDetails: {
    color: "#77718D",
    fontSize: 12,
    marginTop: 5,
  },
  smallButton: {
    backgroundColor: "#F0EDFF",
    borderRadius: 8,
    padding: 9,
  },
  smallButtonText: {
    color: "#6246EA",
    fontWeight: "700",
    fontSize: 12,
  },
  deleteButton: {
    backgroundColor: "#FFF0F2",
    borderRadius: 8,
    padding: 9,
  },
  deleteText: {
    color: "#D62848",
    fontWeight: "700",
    fontSize: 12,
  },
  footer: {
    textAlign: "center",
    color: "#77718D",
    marginTop: 26,
    fontSize: 12,
  },
});